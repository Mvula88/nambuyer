# NamBuyer Marketplace

A marketplace for bargain, urgent-sale and accident-damaged cars in Namibia.

- **Sellers** sign up, list a car (photos, damage report, bargain price vs. market value) and choose **offers** or a timed **auction**.
- **Admins** approve or reject every listing before it goes public.
- **Buyers** browse and filter, send offers or bid, and **chat with the seller on the site**.
- When a seller accepts an offer, the car is marked sold, other offers are declined and the buyer gets a message in their chat.

Built with Next.js + Supabase (database, auth, storage, realtime chat).

## Setup

1. Create a project at [supabase.com](https://supabase.com).
2. In **SQL Editor**, run [`supabase/marketplace-schema.sql`](supabase/marketplace-schema.sql), then
   [`supabase/migration-trust-growth.sql`](supabase/migration-trust-growth.sql) (reports, registration papers,
   verified sellers, boosts, saved searches, notifications, stats), then
   [`supabase/migration-mechanical-status.sql`](supabase/migration-mechanical-status.sql) and
   [`supabase/migration-writeoff-status.sql`](supabase/migration-writeoff-status.sql) and
   [`supabase/migration-scrap-cars.sql`](supabase/migration-scrap-cars.sql) and
   [`supabase/migration-natis-status.sql`](supabase/migration-natis-status.sql) and
   [`supabase/migration-reorder-photos.sql`](supabase/migration-reorder-photos.sql) and
   [`supabase/migration-listing-requests.sql`](supabase/migration-listing-requests.sql) (sellers' edit and removal
   requests need admin approval).
   (The old `schema.sql` / `migration-add-damage-fields.sql` files are from the previous "we buy cars" site and are not needed.)
3. Fill in `.env.local` (copy `.env.example` if it is missing):

   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co          # Project Settings → Data API
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...    # Project Settings → API Keys
   ```

4. Install and run:

   ```bash
   npm install
   npm run dev
   ```

5. Sign up on the site at `/signup`, then make yourself an admin in the SQL Editor:

   ```sql
   update profiles set is_admin = true
   where id = (select id from auth.users where email = 'you@example.com');
   ```

   The admin panel is at `/admin`.

**Payment details for boosts:** put your real bank account in [`src/lib/payment.ts`](src/lib/payment.ts) before going live.
Prices can be changed in the admin panel under **Payments**.

**Email notifications:** on-site notifications always work. To also send emails, create a free
[Resend](https://resend.com) account, verify your domain, and run this once in the SQL Editor:

```sql
select vault.create_secret('re_your_api_key', 'resend_api_key');
select vault.create_secret('NamBuyer <alerts@nambuyer.com>', 'email_from');
select vault.create_secret('https://nambuyer.com', 'site_url');
```

**Facebook ad tracking:** add `?utm_source=facebook&utm_campaign=<ad-name>` to ad links. Sign-ups per source show on the
admin dashboard.

**Email confirmation:** Supabase asks new users to confirm their email by default. To turn it off while testing, go to
**Authentication → Sign In / Providers → Email** and disable "Confirm email".

## Pages

| Route | What it does |
| --- | --- |
| `/` | Home page with latest deals |
| `/cars` | Browse and filter listings |
| `/cars/[id]` | Car details, make an offer / bid, message the seller; sellers accept or decline offers here |
| `/sell` | List a car (login required) |
| `/account` | My listings, my offers, profile |
| `/messages` | Inbox and live chat |
| `/admin` | Approval queue, stats (weekly listings, offers, sales, sign-ups by source, income) |
| `/admin/listings/[id]` | Review a listing, check registration papers, approve / reject / take down |
| `/cars/[id]/edit` | Seller edits their listing (live listings: changes wait for admin approval) |
| `/admin/requests` | Approve or decline sellers' edit and removal requests |
| `/admin/scrap` | End-of-life cars sent in for scrap (private leads, never public) |
| `/admin/reports` | Listings reported by users |
| `/admin/payments` | Confirm EFT payments for boosts, change prices |
| `/admin/verifications` | Check seller IDs for the Verified seller badge |
| `/notifications` | Offers, messages, approvals and saved-search matches |
| `/make/[slug]`, `/town/[slug]` | Google-friendly pages, e.g. `/make/toyota`, `/town/windhoek` |
| `/terms`, `/privacy`, `/safety` | Legal pages and safety tips |
