-- =============================================
-- Migration: trust, growth and income features
--   * Listing reports ("Report this listing")
--   * Private documents: registration papers (per listing) and ID (seller verification)
--     Only the owner and admins can see these files. Buyers only see "Papers checked".
--   * Verified seller badge
--   * Boosts (Featured / Urgent / Bump) paid by manual EFT, confirmed by an admin
--   * Saved searches + alerts
--   * Notifications (on-site, plus email when a Resend API key is stored in Vault)
--   * Sign-up source tracking and admin stats
--
-- Run after marketplace-schema.sql. Safe to run more than once.
-- =============================================

create extension if not exists pg_net;

-- =============================================
-- New columns
-- =============================================

alter table profiles add column if not exists verification_status text not null default 'none';
alter table profiles add column if not exists verified_at timestamptz;
alter table profiles add column if not exists email_notifications boolean not null default true;
do $$ begin
  alter table profiles add constraint profiles_verification_status_check
    check (verification_status in ('none', 'pending', 'verified', 'rejected'));
exception when duplicate_object then null; end $$;

-- Registration papers: none -> submitted (seller uploaded) -> verified / rejected (admin)
alter table listings add column if not exists papers_status text not null default 'none';
do $$ begin
  alter table listings add constraint listings_papers_status_check
    check (papers_status in ('none', 'submitted', 'verified', 'rejected'));
exception when duplicate_object then null; end $$;

-- Seller ticked "I own this car or may sell it"
alter table listings add column if not exists ownership_declared_at timestamptz;
-- Boosts
alter table listings add column if not exists featured_until timestamptz;
alter table listings add column if not exists urgent_until timestamptz;
-- Sort position: set when the listing goes live, reset by a "Bump to top"
alter table listings add column if not exists ranked_at timestamptz;
update listings set ranked_at = created_at where ranked_at is null;
alter table listings alter column ranked_at set default now();
alter table listings add column if not exists sold_at timestamptz;
update listings set sold_at = updated_at where status = 'sold' and sold_at is null;

create index if not exists idx_listings_ranked on listings(ranked_at desc);

-- =============================================
-- Private sign-up details (admins only): terms acceptance and where people came from
-- =============================================

create table if not exists signup_info (
  user_id uuid primary key references profiles(id) on delete cascade,
  source text,
  medium text,
  campaign text,
  referrer text,
  landing_page text,
  terms_accepted_at timestamptz,
  created_at timestamptz default now()
);

create or replace function handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into profiles (id, full_name, location, account_type)
  values (
    new.id,
    coalesce(meta->>'full_name', ''),
    meta->>'location',
    case when meta->>'account_type' = 'seller' then 'seller' else 'buyer' end
  );
  insert into profile_contacts (user_id, phone)
  values (new.id, meta->>'phone');
  insert into signup_info (user_id, source, medium, campaign, referrer, landing_page, terms_accepted_at)
  values (
    new.id,
    left(nullif(meta->>'signup_source', ''), 100),
    left(nullif(meta->>'signup_medium', ''), 100),
    left(nullif(meta->>'signup_campaign', ''), 100),
    left(nullif(meta->>'signup_referrer', ''), 300),
    left(nullif(meta->>'signup_landing', ''), 300),
    case when meta->>'terms_accepted' = 'true' then now() end
  );
  return new;
end;
$$;

insert into signup_info (user_id) select id from profiles on conflict do nothing;

-- =============================================
-- Notifications
-- =============================================

create table if not exists notifications (
  id uuid default gen_random_uuid() primary key,
  user_id uuid not null references profiles(id) on delete cascade,
  kind text not null,
  title text not null,
  body text,
  link text,
  read_at timestamptz,
  emailed_at timestamptz,
  created_at timestamptz default now()
);
create index if not exists idx_notifications_user on notifications(user_id, created_at desc);

create or replace function html_escape(t text)
returns text
language sql
immutable
as $$
  select replace(replace(replace(replace(coalesce(t, ''), '&', '&amp;'), '<', '&lt;'), '>', '&gt;'), '"', '&quot;');
$$;

-- Insert an on-site notification (emails are sent by the trigger below)
create or replace function notify(p_user uuid, p_kind text, p_title text, p_body text, p_link text)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  if p_user is null then return; end if;
  insert into notifications (user_id, kind, title, body, link)
  values (p_user, p_kind, left(p_title, 200), left(p_body, 500), p_link);
end;
$$;

create or replace function notify_admins(p_kind text, p_title text, p_body text, p_link text)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  insert into notifications (user_id, kind, title, body, link)
  select id, p_kind, left(p_title, 200), left(p_body, 500), p_link from profiles where is_admin;
end;
$$;

-- Email a notification through Resend, if configured. To switch email on, run (once):
--   select vault.create_secret('re_xxx', 'resend_api_key');
--   select vault.create_secret('NamBuyer <alerts@yourdomain.com>', 'email_from');
--   select vault.create_secret('https://your-site.com', 'site_url');
create or replace function email_notification()
returns trigger
language plpgsql
security definer set search_path = public, extensions
as $$
declare
  api_key text;
  from_addr text;
  site text;
  addr text;
  wants boolean;
  link_html text := '';
begin
  select decrypted_secret into api_key from vault.decrypted_secrets where name = 'resend_api_key';
  if api_key is null then return new; end if;

  select u.email, p.email_notifications into addr, wants
  from auth.users u join profiles p on p.id = u.id
  where u.id = new.user_id;
  if addr is null or not coalesce(wants, true) then return new; end if;

  select decrypted_secret into from_addr from vault.decrypted_secrets where name = 'email_from';
  select decrypted_secret into site from vault.decrypted_secrets where name = 'site_url';
  from_addr := coalesce(from_addr, 'NamBuyer <onboarding@resend.dev>');
  site := rtrim(coalesce(site, 'http://localhost:3000'), '/');

  if new.link is not null then
    link_html := '<p><a href="' || html_escape(site || new.link) ||
      '" style="display:inline-block;background:#35770b;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:600">Open NamBuyer</a></p>';
  end if;

  perform net.http_post(
    url := 'https://api.resend.com/emails',
    headers := jsonb_build_object('Authorization', 'Bearer ' || api_key, 'Content-Type', 'application/json'),
    body := jsonb_build_object(
      'from', from_addr,
      'to', jsonb_build_array(addr),
      'subject', new.title,
      'html',
        '<div style="font-family:Arial,sans-serif;font-size:15px;color:#1c1917;max-width:520px">' ||
        '<p style="font-size:17px;font-weight:700">' || html_escape(new.title) || '</p>' ||
        '<p>' || html_escape(new.body) || '</p>' || link_html ||
        '<p style="color:#78716c;font-size:12px;margin-top:24px">You get these emails because you have a NamBuyer account. ' ||
        'Turn them off under My account &rarr; Profile.</p></div>'
    )
  );
  update notifications set emailed_at = now() where id = new.id;
  return new;
exception when others then
  -- Never block the action that caused the notification
  return new;
end;
$$;

drop trigger if exists notifications_email on notifications;
create trigger notifications_email
  after insert on notifications
  for each row execute function email_notification();

-- =============================================
-- Private documents (registration papers, ID)
-- =============================================

create table if not exists private_documents (
  id uuid default gen_random_uuid() primary key,
  owner_id uuid not null references profiles(id) on delete cascade,
  listing_id uuid references listings(id) on delete cascade,
  doc_type text not null check (doc_type in ('registration', 'id_document')),
  file_path text not null,
  created_at timestamptz default now()
);
create index if not exists idx_private_documents_listing on private_documents(listing_id);
create index if not exists idx_private_documents_owner on private_documents(owner_id);

-- Uploading papers marks the listing "submitted"; uploading ID puts the seller in the verification queue
create or replace function private_document_added()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  perform set_config('nambuyer.system', 'on', true);
  if new.doc_type = 'registration' and new.listing_id is not null then
    update listings set papers_status = 'submitted'
    where id = new.listing_id and papers_status <> 'verified';
  elsif new.doc_type = 'id_document' then
    update profiles set verification_status = 'pending'
    where id = new.owner_id and verification_status <> 'verified';
    perform notify_admins('verification_request', 'New seller verification request',
      'A seller uploaded their ID to get the Verified seller badge.', '/admin/verifications');
  end if;
  perform set_config('nambuyer.system', 'off', true);
  return new;
end;
$$;

drop trigger if exists private_documents_added on private_documents;
create trigger private_documents_added
  after insert on private_documents
  for each row execute function private_document_added();

-- =============================================
-- Listing reports
-- =============================================

create table if not exists listing_reports (
  id uuid default gen_random_uuid() primary key,
  listing_id uuid not null references listings(id) on delete cascade,
  reporter_id uuid not null references profiles(id) on delete cascade,
  reason text not null check (reason in ('scam', 'not_owner', 'wrong_info', 'already_sold', 'duplicate', 'offensive', 'other')),
  details text check (details is null or length(details) <= 1000),
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz default now(),
  unique (listing_id, reporter_id)
);
create index if not exists idx_listing_reports_status on listing_reports(status, created_at desc);

create or replace function listing_report_added()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  l listings%rowtype;
begin
  select * into l from listings where id = new.listing_id;
  perform notify_admins('report', 'Listing reported: ' || l.year || ' ' || l.make || ' ' || l.model,
    'Reason: ' || replace(new.reason, '_', ' ') || coalesce(' - ' || new.details, ''), '/admin/reports');
  return new;
end;
$$;

drop trigger if exists listing_reports_added on listing_reports;
create trigger listing_reports_added
  after insert on listing_reports
  for each row execute function listing_report_added();

-- =============================================
-- Saved searches
-- =============================================

create table if not exists saved_searches (
  id uuid default gen_random_uuid() primary key,
  user_id uuid not null references profiles(id) on delete cascade,
  make text,
  model text,
  max_price decimal(12,2),
  location text,
  vehicle_status text check (vehicle_status is null or vehicle_status in ('used', 'rebuilt', 'accident_damaged')),
  sale_type text check (sale_type is null or sale_type in ('offers', 'auction')),
  created_at timestamptz default now()
);
create index if not exists idx_saved_searches_user on saved_searches(user_id);

-- =============================================
-- Boosts (paid by EFT, confirmed by an admin)
-- =============================================

create table if not exists boost_options (
  kind text primary key check (kind in ('featured', 'urgent', 'bump')),
  label text not null,
  description text not null,
  price decimal(12,2) not null check (price >= 0),
  days integer not null default 0,
  sort integer not null default 0,
  active boolean not null default true
);

-- Starting prices. Promotions start switched OFF: turn them on in Admin -> Payments when you are ready.
insert into boost_options (kind, label, description, price, days, sort, active) values
  ('featured', 'Featured', 'Top of the home page and search results for 7 days, with a Featured badge.', 150, 7, 1, false),
  ('urgent', 'Urgent sale', 'Red "Urgent sale" badge for 7 days so buyers know you want to sell fast.', 80, 7, 2, false),
  ('bump', 'Bump to top', 'Move your car back to the top of the newest listings, once.', 50, 0, 3, false)
on conflict (kind) do nothing;

create table if not exists boosts (
  id uuid default gen_random_uuid() primary key,
  listing_id uuid not null references listings(id) on delete cascade,
  seller_id uuid not null references profiles(id) on delete cascade,
  kind text not null references boost_options(kind),
  price decimal(12,2) not null,
  days integer not null,
  reference text not null unique,
  status text not null default 'awaiting_payment'
    check (status in ('awaiting_payment', 'payment_sent', 'active', 'cancelled')),
  activated_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz default now()
);
create index if not exists idx_boosts_status on boosts(status, created_at desc);
create index if not exists idx_boosts_listing on boosts(listing_id);

-- Seller asks for a boost and gets a payment reference
create or replace function request_boost(p_listing_id uuid, p_kind text)
returns uuid
language plpgsql
security definer set search_path = public
as $$
declare
  l listings%rowtype;
  o boost_options%rowtype;
  ref text;
  boost_id uuid;
begin
  select * into l from listings where id = p_listing_id;
  if l.id is null or l.seller_id is distinct from auth.uid() then
    raise exception 'You can only promote your own listing.';
  end if;
  if l.status <> 'active' then
    raise exception 'Only live listings can be promoted.';
  end if;
  select * into o from boost_options where kind = p_kind and active;
  if o.kind is null then
    raise exception 'This option is not available.';
  end if;

  -- Reuse an unpaid request for the same option instead of creating duplicates
  select id into boost_id from boosts
  where listing_id = p_listing_id and kind = p_kind and status in ('awaiting_payment', 'payment_sent');
  if boost_id is not null then
    return boost_id;
  end if;

  loop
    ref := 'NB' || upper(substr(md5(gen_random_uuid()::text), 1, 6));
    exit when not exists (select 1 from boosts where reference = ref);
  end loop;

  insert into boosts (listing_id, seller_id, kind, price, days, reference)
  values (p_listing_id, auth.uid(), o.kind, o.price, o.days, ref)
  returning id into boost_id;
  return boost_id;
end;
$$;

-- Seller says "I have paid"
create or replace function mark_boost_paid(p_boost_id uuid)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  b boosts%rowtype;
begin
  update boosts set status = 'payment_sent'
  where id = p_boost_id and seller_id = auth.uid() and status = 'awaiting_payment'
  returning * into b;
  if b.id is null then
    raise exception 'Payment request not found.';
  end if;
  perform notify_admins('payment', 'Payment to confirm: ' || b.reference,
    'A seller says they paid N$' || to_char(b.price, 'FM999,999,990') || ' for a ' || b.kind || ' boost.', '/admin/payments');
end;
$$;

-- Admin confirms payment and switches the boost on
create or replace function confirm_boost(p_boost_id uuid)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  b boosts%rowtype;
  l listings%rowtype;
  ends timestamptz;
begin
  if not is_admin() then
    raise exception 'Admins only.';
  end if;
  select * into b from boosts where id = p_boost_id;
  if b.id is null or b.status not in ('awaiting_payment', 'payment_sent') then
    raise exception 'This payment is not open.';
  end if;
  select * into l from listings where id = b.listing_id;

  if b.kind = 'featured' then
    ends := greatest(now(), coalesce(l.featured_until, now())) + make_interval(days => b.days);
    update listings set featured_until = ends where id = l.id;
  elsif b.kind = 'urgent' then
    ends := greatest(now(), coalesce(l.urgent_until, now())) + make_interval(days => b.days);
    update listings set urgent_until = ends where id = l.id;
  else
    update listings set ranked_at = now() where id = l.id;
  end if;

  update boosts set status = 'active', activated_at = now(), ends_at = ends where id = b.id;

  perform notify(b.seller_id, 'boost', 'Your promotion is live',
    'Payment ' || b.reference || ' received. Your ' || l.year || ' ' || l.make || ' ' || l.model || ' is now promoted.',
    '/cars/' || l.id);
end;
$$;

create or replace function cancel_boost(p_boost_id uuid)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  update boosts set status = 'cancelled'
  where id = p_boost_id and status in ('awaiting_payment', 'payment_sent')
    and (seller_id = auth.uid() or is_admin());
  if not found then
    raise exception 'Payment request not found.';
  end if;
end;
$$;

-- =============================================
-- Guards: sellers cannot give themselves badges, boosts or verification
-- =============================================

create or replace function guard_listing_update()
returns trigger
language plpgsql
as $$
begin
  -- SQL Editor / secret key (no logged-in user) is trusted; RLS already blocks logged-out visitors
  if auth.uid() is null or is_admin() or current_setting('nambuyer.system', true) = 'on' then
    if new.status = 'active' and old.status <> 'active' then
      -- Start the auction clock when the listing goes live
      if new.sale_type = 'auction' and new.auction_ends_at is null then
        new.auction_ends_at := now() + make_interval(days => coalesce(new.auction_days, 7));
      end if;
      -- Newly approved cars appear at the top
      if old.status = 'pending' then
        new.ranked_at := now();
      end if;
    end if;
    if new.status = 'sold' and old.status <> 'sold' then
      new.sold_at := now();
    end if;
    return new;
  end if;

  new.auction_ends_at := old.auction_ends_at;
  new.seller_id := old.seller_id;
  new.highest_bid := old.highest_bid;
  new.bid_count := old.bid_count;
  new.rejection_reason := old.rejection_reason;
  new.papers_status := old.papers_status;
  new.featured_until := old.featured_until;
  new.urgent_until := old.urgent_until;
  new.ranked_at := old.ranked_at;
  new.sold_at := old.sold_at;

  if new.status is distinct from old.status then
    if new.status = 'pending' and old.status = 'rejected' then
      new.rejection_reason := null;
    elsif new.status not in ('withdrawn', 'sold') then
      raise exception 'You cannot change a listing to %', new.status;
    end if;
    if new.status = 'sold' then
      new.sold_at := now();
    end if;
  end if;

  return new;
end;
$$;

-- New listings: always pending, papers start at "none", no boosts
create or replace function guard_listing_insert()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is not null and not is_admin() then
    new.papers_status := 'none';
    new.featured_until := null;
    new.urgent_until := null;
    new.sold_at := null;
  end if;
  new.ranked_at := now();
  return new;
end;
$$;

drop trigger if exists listings_guard_insert on listings;
create trigger listings_guard_insert
  before insert on listings
  for each row execute function guard_listing_insert();

create or replace function guard_profile_update()
returns trigger
language plpgsql
as $$
begin
  -- SQL Editor / secret key (no logged-in user) is trusted; RLS already blocks logged-out visitors
  if auth.uid() is null or is_admin() or current_setting('nambuyer.system', true) = 'on' then
    if new.verification_status = 'verified' and old.verification_status <> 'verified' then
      new.verified_at := now();
    elsif new.verification_status <> 'verified' then
      new.verified_at := null;
    end if;
    return new;
  end if;
  new.verification_status := old.verification_status;
  new.verified_at := old.verified_at;
  new.is_admin := old.is_admin;
  return new;
end;
$$;

drop trigger if exists profiles_guard on profiles;
create trigger profiles_guard
  before update on profiles
  for each row execute function guard_profile_update();

-- =============================================
-- Notification triggers
-- =============================================

-- Listing approved / rejected / papers checked -> seller; new listing -> admins; saved-search matches -> buyers
create or replace function listing_events()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  title text := new.year || ' ' || new.make || ' ' || new.model;
begin
  if tg_op = 'INSERT' then
    perform notify_admins('listing_pending', 'New listing to review: ' || title,
      'Submitted in ' || new.location || ' for N$' || to_char(new.asking_price, 'FM999,999,990') || '.',
      '/admin/listings/' || new.id);
    return new;
  end if;

  if new.status is distinct from old.status then
    if new.status = 'active' and old.status in ('pending', 'rejected') then
      perform notify(new.seller_id, 'listing_approved', 'Your ' || title || ' is live',
        'Our team approved your listing. Buyers can now see it and make offers.', '/cars/' || new.id);

      -- Alert buyers whose saved searches match
      insert into notifications (user_id, kind, title, body, link)
      select distinct s.user_id, 'saved_search',
        left('New match: ' || title || ' for N$' || to_char(new.asking_price, 'FM999,999,990'), 200),
        'A car matching your saved search was just listed in ' || new.location || '.',
        '/cars/' || new.id
      from saved_searches s
      where s.user_id <> new.seller_id
        and (s.make is null or s.make = new.make)
        and (s.model is null or new.model ilike '%' || s.model || '%')
        and (s.max_price is null or new.asking_price <= s.max_price)
        and (s.location is null or s.location = new.location)
        and (s.vehicle_status is null or s.vehicle_status = new.vehicle_status)
        and (s.sale_type is null or s.sale_type = new.sale_type);
    elsif new.status = 'rejected' then
      perform notify(new.seller_id, 'listing_rejected', 'Your ' || title || ' needs changes',
        coalesce('Reason: ' || new.rejection_reason, 'Our team could not approve this listing yet.'), '/cars/' || new.id);
    elsif new.status = 'pending' and old.status = 'rejected' then
      perform notify_admins('listing_pending', 'Listing resubmitted: ' || title, 'A seller resubmitted their listing.',
        '/admin/listings/' || new.id);
    end if;
  end if;

  if new.papers_status is distinct from old.papers_status then
    if new.papers_status = 'verified' then
      perform notify(new.seller_id, 'papers', 'Registration papers checked',
        'Your ' || title || ' now shows "Papers checked" to buyers.', '/cars/' || new.id);
    elsif new.papers_status = 'rejected' then
      perform notify(new.seller_id, 'papers', 'Please upload your papers again',
        'We could not confirm the registration papers for your ' || title || '. Upload a clear photo from your listing page.',
        '/cars/' || new.id);
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists listings_events on listings;
create trigger listings_events
  after insert or update on listings
  for each row execute function listing_events();

-- New offer -> seller; offer accepted / declined -> buyer
create or replace function bid_events()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  l listings%rowtype;
  title text;
begin
  select * into l from listings where id = new.listing_id;
  title := l.year || ' ' || l.make || ' ' || l.model;

  if tg_op = 'INSERT' then
    perform notify(l.seller_id, 'offer',
      case when l.sale_type = 'auction' then 'New bid' else 'New offer' end ||
        ' of N$' || to_char(new.amount, 'FM999,999,990') || ' on your ' || title,
      coalesce('Note from the buyer: ' || new.message, 'Open your listing to accept or decline.'),
      '/cars/' || l.id);
  elsif new.status is distinct from old.status then
    if new.status = 'accepted' then
      perform notify(new.bidder_id, 'offer_accepted', 'Your offer on the ' || title || ' was accepted',
        'The seller accepted N$' || to_char(new.amount, 'FM999,999,990') || '. Chat to arrange viewing and payment.', '/messages');
    elsif new.status = 'declined' then
      perform notify(new.bidder_id, 'offer_declined', 'Your offer on the ' || title || ' was declined',
        'You can make a new offer or look at similar cars.', '/cars/' || l.id);
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists bids_events on bids;
create trigger bids_events
  after insert or update on bids
  for each row execute function bid_events();

-- New chat message -> the other person (once until they open their notifications)
create or replace function message_events()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  c conversations%rowtype;
  l listings%rowtype;
  recipient uuid;
  sender_name text;
  v_link text := '/messages/' || new.conversation_id;
begin
  select * into c from conversations where id = new.conversation_id;
  recipient := case when new.sender_id = c.buyer_id then c.seller_id else c.buyer_id end;

  if exists (select 1 from notifications where user_id = recipient and link = v_link and read_at is null) then
    return new;
  end if;

  select * into l from listings where id = c.listing_id;
  select coalesce(nullif(full_name, ''), 'A NamBuyer member') into sender_name from profiles where id = new.sender_id;
  perform notify(recipient, 'message', 'New message from ' || sender_name,
    'About the ' || l.year || ' ' || l.make || ' ' || l.model || '. Reply on NamBuyer.', v_link);
  return new;
end;
$$;

drop trigger if exists messages_events on messages;
create trigger messages_events
  after insert on messages
  for each row execute function message_events();

-- Admin approves or rejects a seller's ID
create or replace function profile_events()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if new.verification_status is distinct from old.verification_status then
    if new.verification_status = 'verified' then
      perform notify(new.id, 'verification', 'You are now a Verified seller',
        'Your listings now show the Verified seller badge.', '/account');
    elsif new.verification_status = 'rejected' then
      perform notify(new.id, 'verification', 'We could not verify your ID',
        'Please upload a clear photo of your ID again from My account.', '/account?tab=profile');
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_events on profiles;
create trigger profiles_events
  after update on profiles
  for each row execute function profile_events();

-- Mark notifications read
create or replace function mark_notifications_read()
returns void
language sql
security definer set search_path = public
as $$
  update notifications set read_at = now() where user_id = auth.uid() and read_at is null;
$$;

-- =============================================
-- Admin stats
-- =============================================

create or replace function admin_stats()
returns jsonb
language plpgsql
stable
security definer set search_path = public
as $$
declare
  result jsonb;
begin
  if not is_admin() then
    raise exception 'Admins only.';
  end if;

  with weeks as (
    select generate_series(date_trunc('week', now()) - interval '7 weeks', date_trunc('week', now()), interval '1 week') as wk
  )
  select jsonb_build_object(
    'weekly', (
      select jsonb_agg(jsonb_build_object(
        'week', to_char(w.wk, 'YYYY-MM-DD'),
        'listings', (select count(*) from listings where created_at >= w.wk and created_at < w.wk + interval '1 week'),
        'offers', (select count(*) from bids where created_at >= w.wk and created_at < w.wk + interval '1 week'),
        'sold', (select count(*) from listings where sold_at >= w.wk and sold_at < w.wk + interval '1 week'),
        'signups', (select count(*) from profiles where created_at >= w.wk and created_at < w.wk + interval '1 week')
      ) order by w.wk)
      from weeks w
    ),
    'sources', (
      select coalesce(jsonb_agg(jsonb_build_object('source', src, 'signups', n, 'last30', n30) order by n desc), '[]'::jsonb)
      from (
        select coalesce(nullif(source, ''), 'direct / unknown') as src,
          count(*) as n,
          count(*) filter (where created_at >= now() - interval '30 days') as n30
        from signup_info group by 1
      ) s
    ),
    'totals', jsonb_build_object(
      'users', (select count(*) from profiles),
      'sellers', (select count(*) from profiles where account_type = 'seller'),
      'live', (select count(*) from listings where status = 'active'),
      'sold', (select count(*) from listings where status = 'sold'),
      'offers', (select count(*) from bids),
      'open_reports', (select count(*) from listing_reports where status = 'open'),
      'payments_to_confirm', (select count(*) from boosts where status in ('awaiting_payment', 'payment_sent')),
      'verifications_pending', (select count(*) from profiles where verification_status = 'pending'),
      'revenue_month', (select coalesce(sum(price), 0) from boosts where status = 'active' and activated_at >= date_trunc('month', now())),
      'revenue_total', (select coalesce(sum(price), 0) from boosts where status = 'active')
    )
  ) into result;

  return result;
end;
$$;

-- =============================================
-- Row Level Security
-- =============================================

alter table signup_info enable row level security;
alter table notifications enable row level security;
alter table private_documents enable row level security;
alter table listing_reports enable row level security;
alter table saved_searches enable row level security;
alter table boost_options enable row level security;
alter table boosts enable row level security;

drop policy if exists "Admins read signup info" on signup_info;
create policy "Admins read signup info" on signup_info for select using (is_admin());

drop policy if exists "Own notifications" on notifications;
create policy "Own notifications" on notifications for select using (user_id = auth.uid());
drop policy if exists "Update own notifications" on notifications;
create policy "Update own notifications" on notifications for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "Delete own notifications" on notifications;
create policy "Delete own notifications" on notifications for delete using (user_id = auth.uid());

drop policy if exists "View own or admin documents" on private_documents;
create policy "View own or admin documents" on private_documents for select
  using (owner_id = auth.uid() or is_admin());
drop policy if exists "Add own documents" on private_documents;
create policy "Add own documents" on private_documents for insert
  with check (
    owner_id = auth.uid()
    and split_part(file_path, '/', 1) = auth.uid()::text
    and (
      (doc_type = 'id_document' and listing_id is null)
      or (doc_type = 'registration' and exists (select 1 from listings l where l.id = listing_id and l.seller_id = auth.uid()))
    )
  );
drop policy if exists "Delete own or admin documents" on private_documents;
create policy "Delete own or admin documents" on private_documents for delete
  using (owner_id = auth.uid() or is_admin());

drop policy if exists "View own or admin reports" on listing_reports;
create policy "View own or admin reports" on listing_reports for select
  using (reporter_id = auth.uid() or is_admin());
drop policy if exists "Report listings" on listing_reports;
create policy "Report listings" on listing_reports for insert
  with check (reporter_id = auth.uid() and status = 'open');
drop policy if exists "Admins update reports" on listing_reports;
create policy "Admins update reports" on listing_reports for update using (is_admin());

drop policy if exists "Own saved searches" on saved_searches;
create policy "Own saved searches" on saved_searches for select using (user_id = auth.uid());
drop policy if exists "Add own saved searches" on saved_searches;
create policy "Add own saved searches" on saved_searches for insert with check (user_id = auth.uid());
drop policy if exists "Delete own saved searches" on saved_searches;
create policy "Delete own saved searches" on saved_searches for delete using (user_id = auth.uid());

drop policy if exists "Boost options are public" on boost_options;
create policy "Boost options are public" on boost_options for select using (true);
drop policy if exists "Admins manage boost options" on boost_options;
create policy "Admins manage boost options" on boost_options for update using (is_admin());

drop policy if exists "View own or admin boosts" on boosts;
create policy "View own or admin boosts" on boosts for select using (seller_id = auth.uid() or is_admin());

-- =============================================
-- Storage: private documents bucket (not public)
-- Files live under <user id>/...
-- =============================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('private-docs', 'private-docs', false, 10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'application/pdf'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Upload own private docs" on storage.objects;
create policy "Upload own private docs" on storage.objects for insert
  with check (bucket_id = 'private-docs' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Read own or admin private docs" on storage.objects;
create policy "Read own or admin private docs" on storage.objects for select
  using (bucket_id = 'private-docs' and ((storage.foldername(name))[1] = auth.uid()::text or is_admin()));

drop policy if exists "Delete own or admin private docs" on storage.objects;
create policy "Delete own or admin private docs" on storage.objects for delete
  using (bucket_id = 'private-docs' and ((storage.foldername(name))[1] = auth.uid()::text or is_admin()));
