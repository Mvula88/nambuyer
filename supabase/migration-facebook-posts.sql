-- Keep a record of every listing posted to the NamBuyer Facebook Page.
-- Used to show "Posted on ..." links in admin and to stop the automatic
-- post-on-approve from posting the same car twice.

create table if not exists facebook_posts (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings(id) on delete cascade,
  post_id text not null,
  automatic boolean not null default false,
  posted_by uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists facebook_posts_listing_idx on facebook_posts (listing_id, created_at desc);

alter table facebook_posts enable row level security;

drop policy if exists "Admins read facebook posts" on facebook_posts;
create policy "Admins read facebook posts" on facebook_posts
  for select using (is_admin());

drop policy if exists "Admins record facebook posts" on facebook_posts;
create policy "Admins record facebook posts" on facebook_posts
  for insert with check (is_admin() and posted_by = auth.uid());
