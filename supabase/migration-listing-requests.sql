-- =============================================
-- Migration: seller edit & removal requests
--
-- Sellers can no longer change or remove a live listing on their own:
--   * Edits to a live (active) listing are sent to the NamBuyer team and only
--     go live once an admin approves them.
--   * Removing a listing needs a reason and admin approval. Approved removals
--     become "withdrawn" (hidden, never deleted), so the history is kept.
--   * Pending / rejected listings are still being reviewed anyway, so the
--     seller can fix them directly before (re)submitting.
--   * "Mark as sold" stays a direct seller action, so sold cars keep showing
--     as SOLD on the site.
--
-- Run after migration-reorder-photos.sql. Safe to run more than once.
-- =============================================

create table if not exists listing_requests (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings(id) on delete cascade,
  seller_id uuid not null references profiles(id) on delete cascade,
  kind text not null check (kind in ('edit', 'removal')),
  -- Removal only
  reason text check (reason is null or reason in ('sold_elsewhere', 'not_selling', 'car_unavailable', 'other')),
  -- Seller's note (removal explanation or what they changed)
  details text check (details is null or char_length(details) <= 1000),
  -- Edit only: the new values, and the old values at the time of the request (for the admin's before/after view)
  changes jsonb,
  previous jsonb,
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined', 'cancelled')),
  admin_note text check (admin_note is null or char_length(admin_note) <= 1000),
  reviewed_by uuid references profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

-- One open request per listing at a time
create unique index if not exists listing_requests_one_pending
  on listing_requests(listing_id) where status = 'pending';
create index if not exists idx_listing_requests_status on listing_requests(status, created_at desc);

alter table listing_requests enable row level security;

-- Read only: every write goes through the functions below
drop policy if exists "View own or admin listing requests" on listing_requests;
create policy "View own or admin listing requests" on listing_requests for select
  using (seller_id = auth.uid() or is_admin());

-- Fields a seller may ask to change on a live listing.
-- Sale type and auction length are left out: changing them mid-sale would be unfair to bidders.
create or replace function listing_editable_fields()
returns text[]
language sql
immutable
as $$
  select array[
    'make', 'model', 'year', 'mileage', 'color', 'transmission', 'fuel_type', 'condition',
    'vehicle_status', 'natis_status', 'writeoff_status', 'damage_type', 'is_drivable',
    'damage_description', 'known_issues', 'description', 'asking_price', 'market_value', 'location'
  ];
$$;

-- =============================================
-- Guard: sellers cannot edit or remove a live listing directly
-- (same as before, plus the live-listing lock and the removal rule)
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

  -- Once a listing has been approved, its details only change through an approved edit request
  if old.status not in ('pending', 'rejected')
     and (to_jsonb(new) - array['status', 'updated_at']) is distinct from (to_jsonb(old) - array['status', 'updated_at']) then
    raise exception 'Changes to a live listing must be approved by the NamBuyer team. Use "Edit listing" to send them for review.';
  end if;

  if new.status is distinct from old.status then
    if new.status = 'pending' and old.status = 'rejected' then
      new.rejection_reason := null;
    elsif new.status = 'sold' and old.status = 'active' then
      new.sold_at := now();
    elsif new.status = 'withdrawn' then
      raise exception 'To remove a listing, send a removal request with a reason. Our team will review it.';
    else
      raise exception 'You cannot change a listing to %', new.status;
    end if;
  end if;

  return new;
end;
$$;

-- Photos can only be added or removed by the seller before the listing is approved
-- (reordering stays allowed through reorder_listing_photos)
drop policy if exists "Add photos to own listing" on listing_photos;
create policy "Add photos to own listing" on listing_photos for insert
  with check (exists (
    select 1 from listings l
    where l.id = listing_id and l.seller_id = auth.uid() and l.status in ('pending', 'rejected')
  ));

drop policy if exists "Delete photos" on listing_photos;
create policy "Delete photos" on listing_photos for delete
  using (
    is_admin()
    or exists (
      select 1 from listings l
      where l.id = listing_id and l.seller_id = auth.uid() and l.status in ('pending', 'rejected')
    )
  );

-- =============================================
-- Seller: ask for an edit
-- =============================================

create or replace function request_listing_edit(p_listing_id uuid, p_changes jsonb, p_note text default null)
returns uuid
language plpgsql
security definer set search_path = public
as $$
declare
  l listings%rowtype;
  v_changes jsonb;
  v_previous jsonb;
  v_id uuid;
begin
  select * into l from listings where id = p_listing_id for update;
  if l.id is null or l.seller_id is distinct from auth.uid() then
    raise exception 'Listing not found';
  end if;
  if l.status in ('pending', 'rejected') then
    raise exception 'This listing is not live yet, so you can change it directly.';
  end if;
  if l.status <> 'active' then
    raise exception 'Only live listings can be edited.';
  end if;
  if exists (select 1 from listing_requests where listing_id = l.id and status = 'pending') then
    raise exception 'This listing already has a request waiting for our team. Cancel it first to send a new one.';
  end if;

  -- Keep only allowed fields that actually changed
  select jsonb_object_agg(c.key, c.value), jsonb_object_agg(c.key, to_jsonb(l) -> c.key)
    into v_changes, v_previous
  from jsonb_each(coalesce(p_changes, '{}'::jsonb)) c
  where c.key = any(listing_editable_fields())
    and (to_jsonb(l) -> c.key) is distinct from c.value;

  if v_changes is null then
    raise exception 'Nothing was changed.';
  end if;
  if l.sale_type = 'auction' and l.bid_count > 0 and v_changes ? 'asking_price' then
    raise exception 'The starting price cannot change once bids have been placed.';
  end if;
  if l.vehicle_status <> 'end_of_life' and v_changes ->> 'vehicle_status' = 'end_of_life' then
    raise exception 'To sell this car for scrap, ask for the listing to be removed and send it in as a scrap car.';
  end if;

  -- Fails here (not at approval time) if a value has the wrong type
  perform jsonb_populate_record(l, v_changes);

  insert into listing_requests (listing_id, seller_id, kind, details, changes, previous)
  values (l.id, l.seller_id, 'edit', nullif(trim(left(p_note, 1000)), ''), v_changes, v_previous)
  returning id into v_id;

  perform notify_admins('listing_request', 'Edit request: ' || l.year || ' ' || l.make || ' ' || l.model,
    'The seller wants to change: ' || (select string_agg(replace(k, '_', ' '), ', ') from jsonb_object_keys(v_changes) k) || '.',
    '/admin/requests');
  return v_id;
end;
$$;

-- =============================================
-- Seller: ask for removal (with a reason)
-- =============================================

create or replace function request_listing_removal(p_listing_id uuid, p_reason text, p_details text default null)
returns uuid
language plpgsql
security definer set search_path = public
as $$
declare
  l listings%rowtype;
  v_details text := nullif(trim(left(p_details, 1000)), '');
  v_id uuid;
begin
  select * into l from listings where id = p_listing_id for update;
  if l.id is null or l.seller_id is distinct from auth.uid() then
    raise exception 'Listing not found';
  end if;
  if l.status not in ('active', 'pending', 'rejected') then
    raise exception 'This listing cannot be removed.';
  end if;
  if p_reason is null or p_reason not in ('sold_elsewhere', 'not_selling', 'car_unavailable', 'other') then
    raise exception 'Please choose a reason.';
  end if;
  if p_reason = 'other' and v_details is null then
    raise exception 'Please tell us why you want to remove the listing.';
  end if;
  if exists (select 1 from listing_requests where listing_id = l.id and status = 'pending') then
    raise exception 'This listing already has a request waiting for our team. Cancel it first to send a new one.';
  end if;

  insert into listing_requests (listing_id, seller_id, kind, reason, details)
  values (l.id, l.seller_id, 'removal', p_reason, v_details)
  returning id into v_id;

  perform notify_admins('listing_request', 'Removal request: ' || l.year || ' ' || l.make || ' ' || l.model,
    'Reason: ' || case p_reason
      when 'sold_elsewhere' then 'sold somewhere else'
      when 'not_selling' then 'no longer wants to sell'
      when 'car_unavailable' then 'car is no longer available'
      else 'other' end || coalesce(' - ' || v_details, '') || '.',
    '/admin/requests');
  return v_id;
end;
$$;

-- Seller: take back a request that has not been reviewed yet
create or replace function cancel_listing_request(p_request_id uuid)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  update listing_requests set status = 'cancelled'
  where id = p_request_id and seller_id = auth.uid() and status = 'pending';
  if not found then
    raise exception 'This request can no longer be cancelled.';
  end if;
end;
$$;

-- =============================================
-- Admin: approve or decline
-- =============================================

create or replace function review_listing_request(p_request_id uuid, p_approve boolean, p_note text default null)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  r listing_requests%rowtype;
  l listings%rowtype;
  n listings%rowtype;
  v_note text := nullif(trim(left(p_note, 1000)), '');
  title text;
begin
  if not is_admin() then
    raise exception 'Only admins can review requests';
  end if;

  select * into r from listing_requests where id = p_request_id for update;
  if r.id is null or r.status <> 'pending' then
    raise exception 'This request was already handled.';
  end if;
  if not p_approve and v_note is null then
    raise exception 'Please give the seller a reason for declining.';
  end if;

  select * into l from listings where id = r.listing_id for update;
  title := l.year || ' ' || l.make || ' ' || l.model;

  if p_approve then
    if r.kind = 'edit' then
      if l.status <> 'active' then
        raise exception 'The listing is no longer live, so this edit cannot be applied.';
      end if;
      n := jsonb_populate_record(l, r.changes);
      update listings set
        make = n.make, model = n.model, year = n.year, mileage = n.mileage, color = n.color,
        transmission = n.transmission, fuel_type = n.fuel_type, condition = n.condition,
        vehicle_status = n.vehicle_status, natis_status = n.natis_status, writeoff_status = n.writeoff_status,
        damage_type = n.damage_type, is_drivable = n.is_drivable, damage_description = n.damage_description,
        known_issues = n.known_issues, description = n.description, asking_price = n.asking_price,
        market_value = n.market_value, location = n.location
      where id = l.id;
      title := n.year || ' ' || n.make || ' ' || n.model;
      perform notify(r.seller_id, 'listing_request', 'Your changes to the ' || title || ' are live',
        coalesce('Note from our team: ' || v_note, 'Our team approved your changes.'), '/cars/' || l.id);
    else
      if l.status in ('active', 'pending', 'rejected') then
        update listings set status = 'withdrawn' where id = l.id;
      end if;
      -- Let buyers with open offers know the car is gone
      insert into notifications (user_id, kind, title, body, link)
      select distinct b.bidder_id, 'offer_declined', left('The ' || title || ' is no longer for sale', 200),
        'The seller removed this car. Have a look at similar cars on NamBuyer.', '/cars'
      from bids b where b.listing_id = l.id and b.status = 'pending';
      perform notify(r.seller_id, 'listing_request', 'Your ' || title || ' was removed',
        coalesce('Note from our team: ' || v_note, 'Our team approved your request. The listing is no longer shown to buyers.'),
        '/account');
    end if;
  else
    perform notify(r.seller_id, 'listing_request',
      case when r.kind = 'edit' then 'Your changes to the ' || title || ' were not approved'
           else 'Your request to remove the ' || title || ' was not approved' end,
      'Reason: ' || v_note, '/cars/' || l.id);
  end if;

  update listing_requests set
    status = case when p_approve then 'approved' else 'declined' end,
    admin_note = v_note,
    reviewed_by = auth.uid(),
    reviewed_at = now()
  where id = r.id;
end;
$$;

revoke all on function request_listing_edit(uuid, jsonb, text) from public, anon;
revoke all on function request_listing_removal(uuid, text, text) from public, anon;
revoke all on function cancel_listing_request(uuid) from public, anon;
revoke all on function review_listing_request(uuid, boolean, text) from public, anon;
grant execute on function request_listing_edit(uuid, jsonb, text) to authenticated;
grant execute on function request_listing_removal(uuid, text, text) to authenticated;
grant execute on function cancel_listing_request(uuid) to authenticated;
grant execute on function review_listing_request(uuid, boolean, text) to authenticated;
