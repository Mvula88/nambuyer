-- =============================================
-- Migration: end-of-life / scrap cars
-- Owners can submit cars for scrap. These are private leads for the NamBuyer team:
-- they are never published to buyers. Admins buy them or pass them on to scrap yards,
-- then mark them "sold" (deal done) or "rejected" (not interested).
-- Run after migration-writeoff-status.sql. Safe to run more than once.
-- =============================================

alter table listings drop constraint if exists listings_vehicle_status_check;
alter table listings add constraint listings_vehicle_status_check
  check (vehicle_status in ('used', 'rebuilt', 'accident_damaged', 'mechanical', 'end_of_life'));

-- Owner says whether they still have the registration papers (asked for scrap cars)
alter table listings add column if not exists has_papers boolean;

create index if not exists idx_listings_vehicle_status on listings(vehicle_status);

-- Scrap cars are never public, not even after the deal is done
drop policy if exists "View listings" on listings;
create policy "View listings" on listings for select
  using (
    (status in ('active', 'sold') and vehicle_status <> 'end_of_life')
    or seller_id = auth.uid()
    or is_admin()
  );

-- Block publishing a scrap car (also for admins, so it can't happen by mistake)
create or replace function guard_scrap_listing()
returns trigger
language plpgsql
as $$
begin
  if new.vehicle_status = 'end_of_life' and new.status = 'active' then
    raise exception 'Scrap cars are handled by the NamBuyer team and are not published.';
  end if;
  if new.vehicle_status = 'end_of_life' then
    new.sale_type := 'offers';
    new.auction_days := null;
    new.featured_until := null;
    new.urgent_until := null;
  end if;
  return new;
end;
$$;

drop trigger if exists listings_guard_scrap on listings;
create trigger listings_guard_scrap
  before insert or update on listings
  for each row execute function guard_scrap_listing();

-- Same as before, plus scrap-car messages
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
        and (s.sale_type is null or s.sale_type = new.sale_type);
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
        'We could not confirm the registration papers for your ' || title || '. Upload a clear photo from your listing page.',
        '/cars/' || new.id);
    end if;
  end if;

  return new;
end;
$$;
