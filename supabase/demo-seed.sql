-- =============================================
-- Demo data: one demo seller + 6 example listings so you can see the site in action.
-- Remove everything again with supabase/demo-cleanup.sql
-- Photos live in /public/demo on the website.
-- =============================================

-- Demo seller (cannot log in: no password)
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
                        raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values ('00000000-0000-4000-8000-00000000d3e0', '00000000-0000-0000-0000-000000000000', 'authenticated',
        'authenticated', 'demo-seller@nambuyer.example', '', now(),
        '{"provider":"email","providers":["email"]}',
        '{"full_name":"NamBuyer Demo","location":"Windhoek","phone":"081 000 0000","account_type":"seller"}',
        now() - interval '60 days', now())
on conflict (id) do nothing;

insert into listings (id, seller_id, make, model, year, mileage, color, transmission, fuel_type, condition,
                      vehicle_status, damage_type, is_drivable, damage_description, known_issues, description,
                      location, asking_price, market_value, sale_type, auction_days, auction_ends_at, status, created_at)
values
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-00000000d3e0',
   'Volkswagen', 'Golf 7 R', 2018, 96000, 'Lapiz Blue', 'automatic', 'petrol', 'fair',
   'accident_damaged', 'front', true,
   'Front-left impact. Bumper, headlight, fender and radiator support damaged. Engine and DSG gearbox run perfectly, airbags not deployed.',
   null,
   'Full service history at VW. Selling as-is after the accident – perfect for someone who can repair it.',
   'Windhoek', 185000, 320000, 'offers', null, null, 'active', now() - interval '2 hours'),

  ('00000000-0000-4000-8000-0000000000a2', '00000000-0000-4000-8000-00000000d3e0',
   'Mazda', 'Demio 1.5', 2016, 128000, 'Soul Red', 'automatic', 'petrol', 'good',
   'used', null, null, null,
   'Gearbox slips when cold and the check-engine light is on. Body and interior are very clean.',
   'Urgent sale – relocating. Will need a gearbox service or replacement.',
   'Walvis Bay', 65000, 110000, 'offers', null, null, 'active', now() - interval '5 hours'),

  ('00000000-0000-4000-8000-0000000000a3', '00000000-0000-4000-8000-00000000d3e0',
   'Toyota', 'Hilux 2.4 GD-6 Single Cab', 2019, 142000, 'White', 'manual', 'diesel', 'good',
   'rebuilt', null, null, null, null,
   'Rebuilt after a minor front accident – new bumper, grille and headlights fitted. Roadworthy and papers in order.',
   'Oshakati', 260000, 340000, 'offers', null, null, 'active', now() - interval '1 day'),

  ('00000000-0000-4000-8000-0000000000a4', '00000000-0000-4000-8000-00000000d3e0',
   'Mercedes-Benz', 'C200 AMG Line', 2017, 88000, 'Iridium Silver', 'automatic', 'petrol', 'excellent',
   'used', null, null, null, null,
   'Accident-free, one owner, full Mercedes service history. Priced well below market for a quick sale.',
   'Windhoek', 295000, 420000, 'auction', 5, now() + interval '4 days 6 hours', 'active', now() - interval '1 day 3 hours'),

  ('00000000-0000-4000-8000-0000000000a5', '00000000-0000-4000-8000-00000000d3e0',
   'BMW', '320d M Sport', 2020, 61000, 'Alpine White', 'automatic', 'diesel', 'excellent',
   'used', null, null, null, null,
   'Still under motor plan. Owner emigrating – needs it gone this month.',
   'Swakopmund', 395000, 480000, 'offers', null, null, 'active', now() - interval '2 days'),

  ('00000000-0000-4000-8000-0000000000a6', '00000000-0000-4000-8000-00000000d3e0',
   'Opel', 'Corsa 1.4 Enjoy', 2014, 154000, 'Silver', 'manual', 'petrol', 'poor',
   'accident_damaged', 'front', false,
   'Hit a lamp post. Front end, bonnet and radiator destroyed, front-left suspension damaged. Not drivable – needs towing.',
   null,
   'Ideal for spares or a rebuild project. Doors, rear and interior in good condition.',
   'Rehoboth', 18000, 75000, 'auction', 7, now() + interval '6 days', 'active', now() - interval '3 days')
on conflict (id) do nothing;

insert into listing_photos (listing_id, photo_url, photo_path, position) values
  ('00000000-0000-4000-8000-0000000000a1', '/demo/golf-r.jpg', 'demo/golf-r.jpg', 0),
  ('00000000-0000-4000-8000-0000000000a2', '/demo/mazda-demio.jpg', 'demo/mazda-demio.jpg', 0),
  ('00000000-0000-4000-8000-0000000000a3', '/demo/hilux-gd6.jpg', 'demo/hilux-gd6.jpg', 0),
  ('00000000-0000-4000-8000-0000000000a4', '/demo/mercedes-c200.jpg', 'demo/mercedes-c200.jpg', 0),
  ('00000000-0000-4000-8000-0000000000a5', '/demo/bmw-320d.jpg', 'demo/bmw-320d.jpg', 0),
  ('00000000-0000-4000-8000-0000000000a6', '/demo/opel-corsa.jpg', 'demo/opel-corsa.jpg', 0);

-- Show some activity on two listings (bid stats only; no fake bidders)
select set_config('nambuyer.system', 'on', false);
update listings set bid_count = 3, highest_bid = 168000 where id = '00000000-0000-4000-8000-0000000000a1';
update listings set bid_count = 5, highest_bid = 312000 where id = '00000000-0000-4000-8000-0000000000a4';
