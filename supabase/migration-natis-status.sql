-- =============================================
-- Migration: NaTIS registration status
--   new          = still registered to the first owner (bought new)
--   used         = normal used registration (most used cars, local or imported)
--   rebuilt      = repaired after an accident and re-registered as rebuilt
--   deregistered = removed from the NaTIS system (e.g. scrapped off or deregistered by a previous owner)
--   unknown      = seller is not sure
-- "Rebuilt" is now a NaTIS status, not a condition. Run after migration-scrap-cars.sql. Safe to run more than once.
-- =============================================

alter table listings add column if not exists natis_status text;
alter table listings drop constraint if exists listings_natis_status_check;
alter table listings add constraint listings_natis_status_check
  check (natis_status is null or natis_status in ('new', 'used', 'rebuilt', 'deregistered', 'unknown'));

alter table saved_searches add column if not exists natis_status text;
alter table saved_searches drop constraint if exists saved_searches_natis_status_check;
alter table saved_searches add constraint saved_searches_natis_status_check
  check (natis_status is null or natis_status in ('new', 'used', 'rebuilt', 'deregistered', 'unknown'));

-- Old "rebuilt" condition becomes "runs fine" + NaTIS rebuilt
update listings set natis_status = 'rebuilt', vehicle_status = 'used' where vehicle_status = 'rebuilt';
update saved_searches set natis_status = 'rebuilt', vehicle_status = null where vehicle_status = 'rebuilt';

-- Saved-search alerts also match on NaTIS status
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
        'We could not confirm the registration papers for your ' || title || '. Upload a clear photo from your listing page.',
        '/cars/' || new.id);
    end if;
  end if;

  return new;
end;
$$;
