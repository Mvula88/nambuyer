-- =============================================
-- Car check photo + ID before offers (2026-12-13)
--
-- 1. Sellers upload a "car check" photo (the licence disc on the windscreen or
--    the VIN on the car) as well as the registration certificate, so admins can
--    match the papers to the car. Stored as private_documents.doc_type 'vehicle_id'.
-- 2. Buyers must upload their ID before making an offer, and sellers before
--    accepting one. An uploaded ID ('pending') is enough: admins check it afterwards.
-- 3. Admins can ask a seller to add missing documents.
-- Safe to run more than once.
-- =============================================

-- 1. New document type
alter table private_documents drop constraint if exists private_documents_doc_type_check;
alter table private_documents add constraint private_documents_doc_type_check
  check (doc_type in ('registration', 'vehicle_id', 'id_document'));

drop policy if exists "Add own documents" on private_documents;
create policy "Add own documents" on private_documents for insert
  with check (
    owner_id = auth.uid()
    and split_part(file_path, '/', 1) = auth.uid()::text
    and (
      (doc_type = 'id_document' and listing_id is null)
      or (doc_type in ('registration', 'vehicle_id')
          and exists (select 1 from listings l where l.id = listing_id and l.seller_id = auth.uid()))
    )
  );

-- A new registration or car check photo puts the listing's papers back in the admin's queue
create or replace function private_document_added()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  perform set_config('nambuyer.system', 'on', true);
  if new.doc_type in ('registration', 'vehicle_id') and new.listing_id is not null then
    update listings set papers_status = 'submitted'
    where id = new.listing_id and papers_status <> 'verified';
  elsif new.doc_type = 'id_document' then
    update profiles set verification_status = 'pending'
    where id = new.owner_id and verification_status <> 'verified';
    perform notify_admins('verification_request', 'New ID to check',
      'A member uploaded their ID. Check it against their name and phone number.', '/admin/verifications');
  end if;
  perform set_config('nambuyer.system', 'off', true);
  return new;
end;
$$;

-- 2. ID before offers
-- True once the user has uploaded an ID (waiting for check) or been verified
create or replace function has_id_on_file(p_user uuid)
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (select 1 from profiles where id = p_user and verification_status in ('pending', 'verified'));
$$;

create or replace function validate_bid()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  l listings%rowtype;
begin
  select * into l from listings where id = new.listing_id;

  if l.status <> 'active' then
    raise exception 'This car is not open for offers.';
  end if;
  if l.seller_id = new.bidder_id then
    raise exception 'You cannot bid on your own car.';
  end if;
  if not has_id_on_file(new.bidder_id) then
    raise exception 'Please upload your ID before making an offer.';
  end if;
  if l.sale_type = 'auction' then
    if l.auction_ends_at is not null and l.auction_ends_at < now() then
      raise exception 'This auction has ended.';
    end if;
    if l.highest_bid is not null and new.amount <= l.highest_bid then
      raise exception 'Your bid must be higher than the current highest bid.';
    end if;
  end if;

  new.status := 'pending';
  return new;
end;
$$;

create or replace function respond_to_bid(p_bid_id uuid, p_accept boolean)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  b bids%rowtype;
  l listings%rowtype;
  conv_id uuid;
begin
  select * into b from bids where id = p_bid_id;
  select * into l from listings where id = b.listing_id;

  if l.seller_id is distinct from auth.uid() then
    raise exception 'Only the seller can respond to this offer.';
  end if;
  if b.status <> 'pending' then
    raise exception 'This offer is no longer open.';
  end if;

  if not p_accept then
    update bids set status = 'declined' where id = p_bid_id;
    return;
  end if;

  if l.status <> 'active' then
    raise exception 'This listing is no longer active.';
  end if;
  if not has_id_on_file(l.seller_id) then
    raise exception 'Please upload your ID before accepting an offer.';
  end if;

  update bids set status = 'accepted' where id = p_bid_id;
  update bids set status = 'declined'
    where listing_id = l.id and id <> p_bid_id and status = 'pending';

  perform set_config('nambuyer.system', 'on', true);
  update listings set status = 'sold' where id = l.id;
  perform set_config('nambuyer.system', 'off', true);

  select id into conv_id from conversations
  where listing_id = l.id and buyer_id = b.bidder_id;
  if conv_id is null then
    insert into conversations (listing_id, buyer_id, seller_id)
    values (l.id, b.bidder_id, l.seller_id)
    returning id into conv_id;
  end if;

  insert into messages (conversation_id, sender_id, body)
  values (
    conv_id,
    l.seller_id,
    'I have accepted your offer of N$' || to_char(b.amount, 'FM999,999,999') ||
    ' for the ' || l.year || ' ' || l.make || ' ' || l.model ||
    '. Let''s arrange viewing, payment and handover here.'
  );
end;
$$;

-- 3. Admin asks the seller for missing documents (notification + email)
create or replace function request_listing_documents(p_listing uuid)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  l listings%rowtype;
  has_reg boolean;
  has_car boolean;
  missing text;
begin
  if not is_admin() then
    raise exception 'Only admins can do this.';
  end if;
  select * into l from listings where id = p_listing;
  if l.id is null then
    raise exception 'Listing not found.';
  end if;

  select exists (select 1 from private_documents where listing_id = l.id and doc_type = 'registration') into has_reg;
  select exists (select 1 from private_documents where listing_id = l.id and doc_type = 'vehicle_id') into has_car;

  missing := case
    when not has_reg and not has_car then 'the registration certificate and a photo of the licence disc or VIN'
    when not has_reg then 'the registration certificate'
    when not has_car then 'a photo of the licence disc on the windscreen, or of the VIN on the car'
    else 'clearer photos of your documents'
  end;

  perform notify(l.seller_id, 'papers', 'Please add your car documents',
    'To approve your ' || l.year || ' ' || l.make || ' ' || l.model || ', we need ' || missing ||
    '. Add them from your listing page.', '/cars/' || l.id);
end;
$$;

grant execute on function request_listing_documents(uuid) to authenticated;
grant execute on function has_id_on_file(uuid) to authenticated;

-- Clearer message when an admin marks the papers as not valid
create or replace function listing_events()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  title text := new.year || ' ' || new.make || ' ' || new.model;
  scrap boolean := new.vehicle_status = 'end_of_life';
begin
  if tg_op = 'INSERT' then
    if scrap then
      perform notify_admins('scrap', 'New scrap car: ' || title || ' in ' || new.location,
        'Owner asks N$' || to_char(new.asking_price, 'FM999,999,990') ||
          case when new.is_drivable then '. Runs.' else '. Does not run.' end ||
          case when new.has_papers then ' Has papers.' else ' No papers.' end,
        '/admin/listings/' || new.id);
    else
      perform notify_admins('listing_pending', 'New listing to review: ' || title,
        'Submitted in ' || new.location || ' for N$' || to_char(new.asking_price, 'FM999,999,990') || '.',
        '/admin/listings/' || new.id);
    end if;
    return new;
  end if;

  if new.status is distinct from old.status then
    if scrap then
      if new.status = 'sold' then
        perform notify(new.seller_id, 'scrap', 'Deal done for your ' || title,
          'Thank you for selling your car through NamBuyer.', '/account');
      elsif new.status = 'rejected' then
        perform notify(new.seller_id, 'scrap', 'We can''t take your ' || title || ' right now',
          coalesce('Reason: ' || new.rejection_reason, 'Our team is not able to buy this car at the moment.'), '/account');
      end if;
    elsif new.status = 'active' and old.status in ('pending', 'rejected') then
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
        and (s.sale_type is null or s.sale_type = new.sale_type)
        and (s.natis_status is null or s.natis_status = new.natis_status);
    elsif new.status = 'rejected' then
      perform notify(new.seller_id, 'listing_rejected', 'Your ' || title || ' needs changes',
        coalesce('Reason: ' || new.rejection_reason, 'Our team could not approve this listing yet.'), '/cars/' || new.id);
    elsif new.status = 'pending' and old.status = 'rejected' then
      perform notify_admins('listing_pending', 'Listing resubmitted: ' || title, 'A seller resubmitted their listing.',
        '/admin/listings/' || new.id);
    end if;
  end if;

  if not scrap and new.papers_status is distinct from old.papers_status then
    if new.papers_status = 'verified' then
      perform notify(new.seller_id, 'papers', 'Registration papers checked',
        'Your ' || title || ' now shows "Papers checked" to buyers.', '/cars/' || new.id);
    elsif new.papers_status = 'rejected' then
      perform notify(new.seller_id, 'papers', 'Please upload your papers again',
        'We could not match the papers to your ' || title || '. Upload the registration certificate (the paper with your name and the car''s VIN, not the licence disc) and a photo of the licence disc or VIN on the car, from your listing page.',
        '/cars/' || new.id);
    end if;
  end if;

  return new;
end;
$$;
