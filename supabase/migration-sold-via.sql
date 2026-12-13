-- =============================================
-- Record whether a car was sold through NamBuyer (2026-12-13)
--
-- listings.sold_via: 'nambuyer' or 'elsewhere' (null = not asked, e.g. older sales).
-- Set when a seller accepts an offer, when they mark the car sold (they are asked),
-- or when an admin approves a removal request with reason 'sold_nambuyer'.
-- The public /sold page lists cars sold through NamBuyer.
--
-- Also fixes approved edit requests not applying swap settings.
-- Safe to run more than once.
-- =============================================

alter table listings add column if not exists sold_via text;
do $$ begin
  alter table listings add constraint listings_sold_via_check check (sold_via in ('nambuyer', 'elsewhere'));
exception when duplicate_object then null; end $$;

create index if not exists idx_listings_sold_nambuyer on listings(sold_at desc) where status = 'sold' and sold_via = 'nambuyer';

-- New removal reason
alter table listing_requests drop constraint if exists listing_requests_reason_check;
alter table listing_requests add constraint listing_requests_reason_check
  check (reason is null or reason in ('sold_nambuyer', 'sold_elsewhere', 'not_selling', 'car_unavailable', 'other'));

-- Sellers can't set sold_via directly (only through the functions below)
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
  new.sold_via := old.sold_via;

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

-- Seller marks their live car as sold, saying whether it sold through NamBuyer
create or replace function mark_listing_sold(p_listing_id uuid, p_through_nambuyer boolean)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  l listings%rowtype;
begin
  select * into l from listings where id = p_listing_id for update;
  if l.id is null or l.seller_id is distinct from auth.uid() then
    raise exception 'Listing not found';
  end if;
  if l.status <> 'active' then
    raise exception 'Only a live listing can be marked as sold.';
  end if;

  perform set_config('nambuyer.system', 'on', true);
  update listings
    set status = 'sold', sold_via = case when p_through_nambuyer then 'nambuyer' else 'elsewhere' end
    where id = l.id;
  perform set_config('nambuyer.system', 'off', true);
end;
$$;

revoke all on function mark_listing_sold(uuid, boolean) from public, anon;
grant execute on function mark_listing_sold(uuid, boolean) to authenticated;

-- Accepting an offer is a sale through NamBuyer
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
  update listings set status = 'sold', sold_via = 'nambuyer' where id = l.id;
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
  if p_reason is null or p_reason not in ('sold_nambuyer', 'sold_elsewhere', 'not_selling', 'car_unavailable', 'other') then
    raise exception 'Please choose a reason.';
  end if;
  if p_reason = 'sold_nambuyer' and l.status <> 'active' then
    raise exception 'Only a live listing can have been sold through NamBuyer. Please choose another reason.';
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
      when 'sold_nambuyer' then 'sold to a buyer from NamBuyer'
      when 'sold_elsewhere' then 'sold somewhere else'
      when 'not_selling' then 'no longer wants to sell'
      when 'car_unavailable' then 'car is no longer available'
      else 'other' end || coalesce(' - ' || v_details, '') || '.',
    '/admin/requests');
  return v_id;
end;
$$;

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
  sold_here boolean;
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
        market_value = n.market_value, location = n.location,
        open_to_swap = n.open_to_swap, swap_wants = n.swap_wants, swap_topup = n.swap_topup
      where id = l.id;
      title := n.year || ' ' || n.make || ' ' || n.model;
      perform notify(r.seller_id, 'listing_request', 'Your changes to the ' || title || ' are live',
        coalesce('Note from our team: ' || v_note, 'Our team approved your changes.'), '/cars/' || l.id);
    else
      sold_here := r.reason = 'sold_nambuyer' and l.status = 'active';
      if sold_here then
        update listings set status = 'sold', sold_via = 'nambuyer' where id = l.id;
      elsif l.status in ('active', 'pending', 'rejected') then
        update listings set status = 'withdrawn',
          sold_via = case when r.reason = 'sold_elsewhere' then 'elsewhere' else sold_via end
        where id = l.id;
      end if;
      -- Let buyers with open offers know the car is gone
      insert into notifications (user_id, kind, title, body, link)
      select distinct b.bidder_id, 'offer_declined', left('The ' || title || ' is no longer for sale', 200),
        case when sold_here then 'The seller sold this car. Have a look at similar cars on NamBuyer.'
             else 'The seller removed this car. Have a look at similar cars on NamBuyer.' end, '/cars'
      from bids b where b.listing_id = l.id and b.status = 'pending';
      perform notify(r.seller_id, 'listing_request',
        case when sold_here then 'Your ' || title || ' is marked as sold' else 'Your ' || title || ' was removed' end,
        coalesce('Note from our team: ' || v_note,
          case when sold_here then 'Congratulations on your sale, and thank you for using NamBuyer.'
               else 'Our team approved your request. The listing is no longer shown to buyers.' end),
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
