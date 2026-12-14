-- Body type on listings (Cars, Bakkies, SUVs, Minibuses... on the home and browse pages)
-- and a "Saved cars" list behind the heart on each car card.
-- Safe to run more than once.

alter table listings add column if not exists body_type text;
alter table listings drop constraint if exists listings_body_type_check;
alter table listings add constraint listings_body_type_check
  check (body_type is null or body_type in ('car', 'bakkie', 'suv', 'minibus', 'truck', 'other'));

-- Sellers can change the body type on a live listing (goes through the usual edit request)
create or replace function public.listing_editable_fields()
returns text[]
language sql
immutable
as $$
  select array[
    'make', 'model', 'year', 'mileage', 'color', 'transmission', 'fuel_type', 'condition',
    'vehicle_status', 'natis_status', 'writeoff_status', 'damage_type', 'is_drivable',
    'damage_description', 'known_issues', 'description', 'asking_price', 'market_value', 'location',
    'open_to_swap', 'swap_wants', 'swap_topup', 'body_type'
  ];
$$;

-- Saved cars: each member sees and changes only their own list
create table if not exists saved_listings (
  user_id uuid not null references auth.users (id) on delete cascade,
  listing_id uuid not null references listings (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);
create index if not exists saved_listings_listing_idx on saved_listings (listing_id);

alter table saved_listings enable row level security;

drop policy if exists "Members read their saved cars" on saved_listings;
create policy "Members read their saved cars" on saved_listings
  for select using (auth.uid() = user_id);

drop policy if exists "Members save cars" on saved_listings;
create policy "Members save cars" on saved_listings
  for insert with check (auth.uid() = user_id);

drop policy if exists "Members unsave cars" on saved_listings;
create policy "Members unsave cars" on saved_listings
  for delete using (auth.uid() = user_id);

grant select, insert, delete on saved_listings to authenticated;

-- Approving a seller's edit copies body_type across too
CREATE OR REPLACE FUNCTION public.review_listing_request(p_request_id uuid, p_approve boolean, p_note text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
        open_to_swap = n.open_to_swap, swap_wants = n.swap_wants, swap_topup = n.swap_topup,
        body_type = n.body_type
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
$function$;
