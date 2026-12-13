-- =============================================
-- Car parts (2026-12-13)
--
-- A separate Parts section, apart from the cars for sale:
--   kind 'stripping': a car being stripped for parts, with a checklist of parts.
--                     Needs a car check photo (licence disc or VIN) and admin approval.
--   kind 'part':      a single part (rims, bumper, grille...). Goes live straight away.
-- Every listing has its parts in parts_items (a single part has one row), so the
-- search works the same way for both kinds. Each part has an optional price; no price
-- means "ask for a quote".
-- Buyers contact the seller directly by WhatsApp or phone (contact_phone is public
-- while the listing is live).
-- Every 30 days the seller is asked to confirm the listing is still right. With no
-- answer after 7 more days, the listing is hidden (status 'expired') until they confirm.
-- Safe to run more than once.
-- =============================================

-- ---------- Tables ----------

create table if not exists parts_listings (
  id uuid default gen_random_uuid() primary key,
  seller_id uuid not null references profiles(id) on delete cascade,
  kind text not null check (kind in ('stripping', 'part')),
  make text not null,
  model text not null,
  -- Stripping car: both are the car's year. Single part: the years it fits (either may be empty).
  year_from int check (year_from between 1950 and 2100),
  year_to int check (year_to between 1950 and 2100),
  engine text,
  transmission text check (transmission in ('manual', 'automatic')),
  part_condition text check (part_condition in ('new', 'used_good', 'used_fair', 'damaged')),
  description text check (char_length(description) <= 2000),
  location text not null,
  contact_phone text not null check (char_length(contact_phone) between 6 and 20),
  status text not null default 'pending'
    check (status in ('pending', 'active', 'rejected', 'expired', 'closed', 'removed')),
  rejection_reason text,
  checked_at timestamptz not null default now(),
  reminded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_parts_listings_status on parts_listings(status, created_at desc);
create index if not exists idx_parts_listings_seller on parts_listings(seller_id);

create table if not exists parts_items (
  id uuid default gen_random_uuid() primary key,
  listing_id uuid not null references parts_listings(id) on delete cascade,
  -- A key from the app's parts list (e.g. 'front_bumper'), or 'other' with its own label
  part_key text not null check (part_key ~ '^[a-z_]{2,40}$'),
  label text not null check (char_length(label) between 2 and 60),
  available boolean not null default true,
  price numeric check (price is null or price >= 0),
  position int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists idx_parts_items_listing on parts_items(listing_id);
create index if not exists idx_parts_items_key on parts_items(part_key) where available;

create table if not exists parts_photos (
  id uuid default gen_random_uuid() primary key,
  listing_id uuid not null references parts_listings(id) on delete cascade,
  photo_url text not null,
  photo_path text not null,
  position int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists idx_parts_photos_listing on parts_photos(listing_id);

-- The car check photo of a stripping car is a private document linked to the parts listing
alter table private_documents add column if not exists parts_listing_id uuid references parts_listings(id) on delete cascade;
create index if not exists idx_private_documents_parts on private_documents(parts_listing_id);

drop policy if exists "Add own documents" on private_documents;
create policy "Add own documents" on private_documents for insert
  with check (
    owner_id = auth.uid()
    and split_part(file_path, '/', 1) = auth.uid()::text
    and (
      (doc_type in ('id_document', 'selfie') and listing_id is null and parts_listing_id is null)
      or (doc_type in ('registration', 'vehicle_id') and parts_listing_id is null
          and exists (select 1 from listings l where l.id = listing_id and l.seller_id = auth.uid()))
      or (doc_type = 'vehicle_id' and listing_id is null
          and exists (select 1 from parts_listings p where p.id = parts_listing_id and p.seller_id = auth.uid()))
    )
  );

-- ---------- Row level security ----------

alter table parts_listings enable row level security;
alter table parts_items enable row level security;
alter table parts_photos enable row level security;

drop policy if exists "View parts listings" on parts_listings;
create policy "View parts listings" on parts_listings for select
  using (status = 'active' or seller_id = auth.uid() or is_admin());

drop policy if exists "Create own parts listing" on parts_listings;
create policy "Create own parts listing" on parts_listings for insert
  with check (seller_id = auth.uid());

drop policy if exists "Update own parts listing" on parts_listings;
create policy "Update own parts listing" on parts_listings for update
  using (seller_id = auth.uid() or is_admin());

drop policy if exists "Admins delete parts listings" on parts_listings;
create policy "Admins delete parts listings" on parts_listings for delete
  using (is_admin());

-- Items and photos follow their listing (the subquery is itself limited by the policy above)
drop policy if exists "View parts items" on parts_items;
create policy "View parts items" on parts_items for select
  using (exists (select 1 from parts_listings p where p.id = listing_id));

drop policy if exists "Manage own parts items" on parts_items;
create policy "Manage own parts items" on parts_items for all
  using (is_admin() or exists (select 1 from parts_listings p where p.id = listing_id and p.seller_id = auth.uid()))
  with check (is_admin() or exists (select 1 from parts_listings p where p.id = listing_id and p.seller_id = auth.uid()));

drop policy if exists "View parts photos" on parts_photos;
create policy "View parts photos" on parts_photos for select
  using (exists (select 1 from parts_listings p where p.id = listing_id));

drop policy if exists "Add photos to own parts listing" on parts_photos;
create policy "Add photos to own parts listing" on parts_photos for insert
  with check (exists (select 1 from parts_listings p where p.id = listing_id and p.seller_id = auth.uid()));

drop policy if exists "Delete parts photos" on parts_photos;
create policy "Delete parts photos" on parts_photos for delete
  using (is_admin() or exists (select 1 from parts_listings p where p.id = listing_id and p.seller_id = auth.uid()));

-- ---------- Guards ----------

-- New listings: stripping cars wait for approval, single parts go live straight away
create or replace function guard_parts_insert()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if auth.uid() is null or is_admin() then return new; end if;
  new.status := case when new.kind = 'stripping' then 'pending' else 'active' end;
  new.rejection_reason := null;
  new.checked_at := now();
  new.reminded_at := null;
  new.created_at := now();
  return new;
end;
$$;

drop trigger if exists parts_listings_guard_insert on parts_listings;
create trigger parts_listings_guard_insert
  before insert on parts_listings
  for each row execute function guard_parts_insert();

-- Sellers may change the description, town, phone and engine/gearbox details. Status
-- changes go through the functions below; the car itself can't be swapped for another.
create or replace function guard_parts_update()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  new.updated_at := now();
  if auth.uid() is null or is_admin() or current_setting('nambuyer.system', true) = 'on' then
    return new;
  end if;
  new.seller_id := old.seller_id;
  new.kind := old.kind;
  new.make := old.make;
  new.model := old.model;
  new.year_from := old.year_from;
  new.year_to := old.year_to;
  new.status := old.status;
  new.rejection_reason := old.rejection_reason;
  new.checked_at := old.checked_at;
  new.reminded_at := old.reminded_at;
  new.created_at := old.created_at;
  return new;
end;
$$;

drop trigger if exists parts_listings_guard_update on parts_listings;
create trigger parts_listings_guard_update
  before update on parts_listings
  for each row execute function guard_parts_update();

-- Admins hear about new stripping cars to approve
create or replace function parts_listing_added()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if new.status = 'pending' then
    perform notify_admins('parts_review', 'New stripping car to approve',
      new.make || ' ' || new.model || ' in ' || new.location || '. Check the car check photo, then approve it.',
      '/admin/parts/' || new.id);
  end if;
  return new;
end;
$$;

drop trigger if exists parts_listings_added on parts_listings;
create trigger parts_listings_added
  after insert on parts_listings
  for each row execute function parts_listing_added();

-- ---------- Actions ----------

-- Seller: "Still stripping / still have it". Restarts the 30 days and shows an expired listing again.
create or replace function confirm_parts_listing(p_listing uuid)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  l parts_listings%rowtype;
begin
  select * into l from parts_listings where id = p_listing for update;
  if not found or l.seller_id <> auth.uid() then
    raise exception 'Listing not found.';
  end if;
  if l.status not in ('active', 'expired', 'pending') then
    raise exception 'This listing is closed.';
  end if;
  perform set_config('nambuyer.system', 'on', true);
  update parts_listings
  set checked_at = now(), reminded_at = null,
      status = case when status = 'expired' then 'active' else status end
  where id = p_listing;
  perform set_config('nambuyer.system', 'off', true);
end;
$$;

-- Seller: everything is sold or the car is gone
create or replace function close_parts_listing(p_listing uuid)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  l parts_listings%rowtype;
begin
  select * into l from parts_listings where id = p_listing for update;
  if not found or l.seller_id <> auth.uid() then
    raise exception 'Listing not found.';
  end if;
  if l.status in ('closed', 'removed') then return; end if;
  perform set_config('nambuyer.system', 'on', true);
  update parts_listings set status = 'closed' where id = p_listing;
  update parts_items set available = false where listing_id = p_listing;
  perform set_config('nambuyer.system', 'off', true);
end;
$$;

-- Admin: approve or reject a stripping car, or remove any parts listing
create or replace function review_parts_listing(p_listing uuid, p_action text, p_reason text default null)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  l parts_listings%rowtype;
  t text;
begin
  if not is_admin() then raise exception 'Admins only.'; end if;
  select * into l from parts_listings where id = p_listing for update;
  if not found then raise exception 'Listing not found.'; end if;
  t := l.make || ' ' || l.model;

  if p_action = 'approve' then
    update parts_listings set status = 'active', rejection_reason = null, checked_at = now(), reminded_at = null
    where id = p_listing;
    perform notify(l.seller_id, 'parts_approved', 'Your parts listing is live',
      'Your ' || t || ' is now on the NamBuyer Parts page. Tap a part when it''s gone, so buyers only call about parts you still have.',
      '/parts/' || p_listing);
  elsif p_action = 'reject' then
    update parts_listings set status = 'rejected', rejection_reason = nullif(trim(p_reason), '') where id = p_listing;
    perform notify(l.seller_id, 'parts_rejected', 'Your parts listing was not approved',
      coalesce('Reason: ' || nullif(trim(p_reason), ''), 'Contact NamBuyer on WhatsApp if you have questions.'),
      '/parts/' || p_listing);
  elsif p_action = 'remove' then
    update parts_listings set status = 'removed', rejection_reason = nullif(trim(p_reason), '') where id = p_listing;
    perform notify(l.seller_id, 'parts_removed', 'Your parts listing was taken down',
      coalesce('Reason: ' || nullif(trim(p_reason), ''), 'Contact NamBuyer on WhatsApp if you have questions.'),
      '/parts/' || p_listing);
  else
    raise exception 'Unknown action.';
  end if;
end;
$$;

-- ---------- 30-day check (runs daily) ----------

create or replace function parts_daily_check()
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  r record;
begin
  perform set_config('nambuyer.system', 'on', true);

  -- No answer 7 days after the reminder: hide the listing
  for r in
    select id, seller_id, make, model from parts_listings
    where status = 'active' and reminded_at is not null and reminded_at < now() - interval '7 days'
  loop
    update parts_listings set status = 'expired' where id = r.id;
    perform notify(r.seller_id, 'parts_expired', 'Your parts listing is hidden',
      'We didn''t hear back about your ' || r.make || ' ' || r.model || ', so buyers can''t see it now. Open it and tap "Still available" to show it again.',
      '/parts/' || r.id);
  end loop;

  -- 30 days since the last check: ask the seller
  for r in
    select id, seller_id, kind, make, model from parts_listings
    where status = 'active' and reminded_at is null and checked_at < now() - interval '30 days'
  loop
    update parts_listings set reminded_at = now() where id = r.id;
    perform notify(r.seller_id, 'parts_check',
      case when r.kind = 'stripping' then 'Still stripping your ' || r.make || ' ' || r.model || '?'
           else 'Do you still have your part for the ' || r.make || ' ' || r.model || '?' end,
      'Open the listing, untick the parts that are gone and tap "Still available". If you don''t, we hide it in 7 days.',
      '/parts/' || r.id);
  end loop;

  perform set_config('nambuyer.system', 'off', true);
end;
$$;

revoke execute on function parts_daily_check() from public, anon, authenticated;

create extension if not exists pg_cron;
select cron.schedule('parts-daily-check', '0 6 * * *', 'select public.parts_daily_check()');
