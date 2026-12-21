-- Parts listings can be posted to the NamBuyer Facebook Page too.
-- A facebook_posts row now belongs to either a car listing or a parts listing.

alter table facebook_posts alter column listing_id drop not null;
alter table facebook_posts add column if not exists parts_listing_id uuid references parts_listings(id) on delete cascade;

alter table facebook_posts drop constraint if exists facebook_posts_one_listing;
alter table facebook_posts add constraint facebook_posts_one_listing
  check ((listing_id is null) <> (parts_listing_id is null));

create index if not exists facebook_posts_parts_idx on facebook_posts (parts_listing_id, created_at desc);
