-- =============================================
-- NamBuyer Marketplace - Database Schema
-- Run this whole file in your Supabase SQL Editor.
--
-- Users list bargain / damaged cars, admins approve listings,
-- buyers make offers or bid, and both sides chat on the site.
-- =============================================

-- =============================================
-- Profiles (one per auth user)
-- =============================================

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  location text,
  -- Everyone starts as a buyer; becomes a seller via "Sell your car"
  account_type text not null default 'buyer' check (account_type in ('buyer', 'seller')),
  is_admin boolean not null default false,
  created_at timestamptz default now()
);

-- Phone numbers are private: only the owner and admins can read them
create table if not exists profile_contacts (
  user_id uuid primary key references profiles(id) on delete cascade,
  phone text
);

-- Create a profile automatically when someone signs up.
-- Sign-up passes full_name, account_type and (for sellers) phone and location as user metadata.
create or replace function handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into profiles (id, full_name, location, account_type)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.raw_user_meta_data->>'location',
    case when new.raw_user_meta_data->>'account_type' = 'seller' then 'seller' else 'buyer' end
  );
  insert into profile_contacts (user_id, phone)
  values (new.id, new.raw_user_meta_data->>'phone');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

create or replace function is_admin()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select coalesce((select is_admin from profiles where id = auth.uid()), false);
$$;

-- =============================================
-- Listings
-- =============================================

create table if not exists listings (
  id uuid default gen_random_uuid() primary key,
  seller_id uuid not null references profiles(id) on delete cascade,
  make text not null,
  model text not null,
  year integer not null,
  mileage integer not null,
  color text not null,
  transmission text not null check (transmission in ('manual', 'automatic')),
  fuel_type text not null check (fuel_type in ('petrol', 'diesel')),
  condition text not null check (condition in ('excellent', 'good', 'fair', 'poor')),
  vehicle_status text not null default 'used' check (vehicle_status in ('used', 'rebuilt', 'accident_damaged')),
  damage_type text check (damage_type in ('front', 'rear', 'side', 'rollover', 'flood', 'fire', 'hail', 'multiple')),
  is_drivable boolean,
  damage_description text,
  known_issues text,
  description text,
  location text not null,
  asking_price decimal(12,2) not null check (asking_price > 0),
  -- Seller's estimate of normal market value, used to show the bargain discount
  market_value decimal(12,2) check (market_value is null or market_value > 0),
  sale_type text not null default 'offers' check (sale_type in ('offers', 'auction')),
  -- Auction countdown starts when an admin approves the listing
  auction_days integer check (auction_days between 1 and 30),
  auction_ends_at timestamptz,
  status text not null default 'pending' check (status in ('pending', 'active', 'rejected', 'sold', 'withdrawn')),
  rejection_reason text,
  -- Maintained by triggers so everyone can see bid activity without seeing bidders
  highest_bid decimal(12,2),
  bid_count integer not null default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists listing_photos (
  id uuid default gen_random_uuid() primary key,
  listing_id uuid references listings(id) on delete cascade not null,
  photo_url text not null,
  photo_path text not null,
  position integer not null default 0,
  created_at timestamptz default now()
);

-- =============================================
-- Bids / offers
-- =============================================

create table if not exists bids (
  id uuid default gen_random_uuid() primary key,
  listing_id uuid not null references listings(id) on delete cascade,
  bidder_id uuid not null references profiles(id) on delete cascade,
  amount decimal(12,2) not null check (amount > 0),
  message text,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'withdrawn')),
  created_at timestamptz default now()
);

-- =============================================
-- Conversations & messages
-- =============================================

create table if not exists conversations (
  id uuid default gen_random_uuid() primary key,
  listing_id uuid not null references listings(id) on delete cascade,
  buyer_id uuid not null references profiles(id) on delete cascade,
  seller_id uuid not null references profiles(id) on delete cascade,
  last_message_at timestamptz default now(),
  created_at timestamptz default now(),
  unique (listing_id, buyer_id)
);

create table if not exists messages (
  id uuid default gen_random_uuid() primary key,
  conversation_id uuid not null references conversations(id) on delete cascade,
  sender_id uuid not null references profiles(id) on delete cascade,
  body text not null check (length(trim(body)) > 0),
  read_at timestamptz,
  created_at timestamptz default now()
);

-- =============================================
-- Indexes
-- =============================================

create index if not exists idx_listings_status on listings(status);
create index if not exists idx_listings_seller on listings(seller_id);
create index if not exists idx_listings_created on listings(created_at desc);
create index if not exists idx_listing_photos_listing on listing_photos(listing_id);
create index if not exists idx_bids_listing on bids(listing_id);
create index if not exists idx_bids_bidder on bids(bidder_id);
create index if not exists idx_conversations_buyer on conversations(buyer_id);
create index if not exists idx_conversations_seller on conversations(seller_id);
create index if not exists idx_messages_conversation on messages(conversation_id, created_at);

-- =============================================
-- Triggers
-- =============================================

create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists listings_updated_at on listings;
create trigger listings_updated_at
  before update on listings
  for each row execute function update_updated_at();

-- Sellers may not approve their own listings or tamper with bid stats.
-- They can withdraw a listing or mark it sold. Editing a rejected listing
-- sends it back to the admin queue.
create or replace function guard_listing_update()
returns trigger
language plpgsql
as $$
begin
  if is_admin() or current_setting('nambuyer.system', true) = 'on' then
    -- Start the auction clock when the listing goes live
    if new.status = 'active' and old.status <> 'active'
       and new.sale_type = 'auction' and new.auction_ends_at is null then
      new.auction_ends_at := now() + make_interval(days => coalesce(new.auction_days, 7));
    end if;
    return new;
  end if;

  new.auction_ends_at := old.auction_ends_at;

  new.seller_id := old.seller_id;
  new.highest_bid := old.highest_bid;
  new.bid_count := old.bid_count;
  new.rejection_reason := old.rejection_reason;

  if new.status is distinct from old.status then
    if new.status = 'pending' and old.status = 'rejected' then
      new.rejection_reason := null;
    elsif new.status not in ('withdrawn', 'sold') then
      raise exception 'You cannot change a listing to %', new.status;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists listings_guard on listings;
create trigger listings_guard
  before update on listings
  for each row execute function guard_listing_update();

-- Validate a new bid before it is saved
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

drop trigger if exists bids_validate on bids;
create trigger bids_validate
  before insert on bids
  for each row execute function validate_bid();

-- Keep listings.highest_bid / bid_count in sync
create or replace function refresh_bid_stats()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  lid uuid := coalesce(new.listing_id, old.listing_id);
begin
  perform set_config('nambuyer.system', 'on', true);
  update listings set
    highest_bid = (select max(amount) from bids where listing_id = lid and status in ('pending', 'accepted')),
    bid_count = (select count(*) from bids where listing_id = lid and status in ('pending', 'accepted'))
  where id = lid;
  perform set_config('nambuyer.system', 'off', true);
  return null;
end;
$$;

drop trigger if exists bids_stats on bids;
create trigger bids_stats
  after insert or update or delete on bids
  for each row execute function refresh_bid_stats();

-- Bump the conversation when a message arrives
create or replace function touch_conversation()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  update conversations set last_message_at = new.created_at where id = new.conversation_id;
  return new;
end;
$$;

drop trigger if exists messages_touch on messages;
create trigger messages_touch
  after insert on messages
  for each row execute function touch_conversation();

-- =============================================
-- RPC functions (called from the website)
-- =============================================

-- Open (or reuse) a chat between the current user and a listing's seller
create or replace function start_conversation(p_listing_id uuid)
returns uuid
language plpgsql
security definer set search_path = public
as $$
declare
  l listings%rowtype;
  conv_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Please log in first.';
  end if;

  select * into l from listings where id = p_listing_id;
  if l.id is null or l.status not in ('active', 'sold') then
    raise exception 'Listing not available.';
  end if;
  if l.seller_id = auth.uid() then
    raise exception 'This is your own listing.';
  end if;

  select id into conv_id from conversations
  where listing_id = p_listing_id and buyer_id = auth.uid();

  if conv_id is null then
    insert into conversations (listing_id, buyer_id, seller_id)
    values (p_listing_id, auth.uid(), l.seller_id)
    returning id into conv_id;
  end if;

  return conv_id;
end;
$$;

-- Seller accepts or declines a bid. Accepting marks the car sold,
-- declines the other open bids and posts a message to the buyer.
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

-- Bidder withdraws their own open bid
create or replace function withdraw_bid(p_bid_id uuid)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  update bids set status = 'withdrawn'
  where id = p_bid_id and bidder_id = auth.uid() and status = 'pending';
  if not found then
    raise exception 'Offer not found or no longer open.';
  end if;
end;
$$;

-- Mark the other person's messages in a conversation as read
create or replace function mark_conversation_read(p_conversation_id uuid)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  update messages m set read_at = now()
  from conversations c
  where m.conversation_id = p_conversation_id
    and c.id = m.conversation_id
    and auth.uid() in (c.buyer_id, c.seller_id)
    and m.sender_id <> auth.uid()
    and m.read_at is null;
end;
$$;

-- =============================================
-- Row Level Security
-- =============================================

alter table profiles enable row level security;
alter table profile_contacts enable row level security;
alter table listings enable row level security;
alter table listing_photos enable row level security;
alter table bids enable row level security;
alter table conversations enable row level security;
alter table messages enable row level security;

-- Profiles: names/locations are public, users edit their own
drop policy if exists "Profiles are public" on profiles;
create policy "Profiles are public" on profiles for select using (true);

drop policy if exists "Users update own profile" on profiles;
create policy "Users update own profile" on profiles for update
  using (id = auth.uid())
  with check (id = auth.uid() and is_admin = (select p.is_admin from profiles p where p.id = auth.uid()));

-- Contacts: owner and admins only
drop policy if exists "Own contact details" on profile_contacts;
create policy "Own contact details" on profile_contacts for select
  using (user_id = auth.uid() or is_admin());

drop policy if exists "Update own contact details" on profile_contacts;
create policy "Update own contact details" on profile_contacts for update
  using (user_id = auth.uid());

-- Listings: public sees approved/sold cars; sellers see their own; admins see all
drop policy if exists "View listings" on listings;
create policy "View listings" on listings for select
  using (status in ('active', 'sold') or seller_id = auth.uid() or is_admin());

drop policy if exists "Create own listing" on listings;
create policy "Create own listing" on listings for insert
  with check (seller_id = auth.uid() and status = 'pending');

drop policy if exists "Update own listing" on listings;
create policy "Update own listing" on listings for update
  using (seller_id = auth.uid() or is_admin());

drop policy if exists "Admins delete listings" on listings;
create policy "Admins delete listings" on listings for delete
  using (is_admin());

-- Photos follow their listing
drop policy if exists "View listing photos" on listing_photos;
create policy "View listing photos" on listing_photos for select
  using (exists (select 1 from listings l where l.id = listing_id));

drop policy if exists "Add photos to own listing" on listing_photos;
create policy "Add photos to own listing" on listing_photos for insert
  with check (exists (select 1 from listings l where l.id = listing_id and l.seller_id = auth.uid()));

drop policy if exists "Delete photos" on listing_photos;
create policy "Delete photos" on listing_photos for delete
  using (is_admin() or exists (select 1 from listings l where l.id = listing_id and l.seller_id = auth.uid()));

-- Bids: bidder, the listing's seller and admins can see them
drop policy if exists "View bids" on bids;
create policy "View bids" on bids for select
  using (
    bidder_id = auth.uid()
    or is_admin()
    or exists (select 1 from listings l where l.id = listing_id and l.seller_id = auth.uid())
  );

drop policy if exists "Place bids" on bids;
create policy "Place bids" on bids for insert
  with check (bidder_id = auth.uid());

-- Conversations & messages: participants and admins only
drop policy if exists "View own conversations" on conversations;
create policy "View own conversations" on conversations for select
  using (auth.uid() in (buyer_id, seller_id) or is_admin());

drop policy if exists "View messages" on messages;
create policy "View messages" on messages for select
  using (exists (
    select 1 from conversations c
    where c.id = conversation_id and (auth.uid() in (c.buyer_id, c.seller_id) or is_admin())
  ));

drop policy if exists "Send messages" on messages;
create policy "Send messages" on messages for insert
  with check (
    sender_id = auth.uid()
    and exists (
      select 1 from conversations c
      where c.id = conversation_id and auth.uid() in (c.buyer_id, c.seller_id)
    )
  );

-- =============================================
-- Realtime chat
-- =============================================

do $$
begin
  alter publication supabase_realtime add table messages;
exception when duplicate_object then null;
end $$;

-- =============================================
-- Storage: car photos live under <user id>/<listing id>/...
-- =============================================

insert into storage.buckets (id, name, public)
values ('car-photos', 'car-photos', true)
on conflict (id) do nothing;

-- Remove the old "anyone can upload" policies from the original site
drop policy if exists "Anyone can upload car photos" on storage.objects;
drop policy if exists "Anyone can view car photos" on storage.objects;
drop policy if exists "Admins can delete car photos" on storage.objects;

drop policy if exists "Users upload own car photos" on storage.objects;
create policy "Users upload own car photos" on storage.objects for insert
  with check (bucket_id = 'car-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Public car photos" on storage.objects;
create policy "Public car photos" on storage.objects for select
  using (bucket_id = 'car-photos');

drop policy if exists "Users delete own car photos" on storage.objects;
create policy "Users delete own car photos" on storage.objects for delete
  using (bucket_id = 'car-photos' and ((storage.foldername(name))[1] = auth.uid()::text or is_admin()));

-- =============================================
-- Make yourself an admin (after signing up on the site):
--   update profiles set is_admin = true
--   where id = (select id from auth.users where email = 'you@example.com');
-- =============================================
