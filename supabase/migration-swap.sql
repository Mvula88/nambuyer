-- =============================================
-- Swap option: a seller can say they are also open to swapping their car,
-- what they'd swap for, and which way a cash top-up goes.
-- Run once in the Supabase SQL Editor. Safe to run again.
-- =============================================

alter table listings add column if not exists open_to_swap boolean not null default false;
alter table listings add column if not exists swap_wants text;
alter table listings add column if not exists swap_topup text;

alter table listings drop constraint if exists listings_swap_topup_check;
alter table listings add constraint listings_swap_topup_check
  check (swap_topup is null or swap_topup in ('seller_adds', 'buyer_adds', 'either'));

alter table listings drop constraint if exists listings_swap_wants_length;
alter table listings add constraint listings_swap_wants_length
  check (swap_wants is null or char_length(swap_wants) <= 200);

create index if not exists idx_listings_open_to_swap on listings(open_to_swap) where open_to_swap;

-- Sellers may change the swap details on a live listing (through an edit request, like other details)
create or replace function listing_editable_fields()
returns text[]
language sql
immutable
as $$
  select array[
    'make', 'model', 'year', 'mileage', 'color', 'transmission', 'fuel_type', 'condition',
    'vehicle_status', 'natis_status', 'writeoff_status', 'damage_type', 'is_drivable',
    'damage_description', 'known_issues', 'description', 'asking_price', 'market_value', 'location',
    'open_to_swap', 'swap_wants', 'swap_topup'
  ];
$$;
