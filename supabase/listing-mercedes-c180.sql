-- 2007 Mercedes-Benz C180 (W204), Oshakati. Photos live in /public/listings/mercedes-c180-w204 on the website.
-- Seller: the first admin account. Safe to run more than once.

insert into listings (id, seller_id, make, model, year, mileage, color, transmission, fuel_type, condition,
                      vehicle_status, known_issues, description, location, asking_price, market_value,
                      sale_type, status, ownership_declared_at)
select 'c1800000-2007-4204-8000-000000000001', p.id,
  'Mercedes-Benz', 'C180 (W204) AMG Sport Pack', 2007, 280429, 'Silver', 'manual', 'petrol', 'good',
  'used',
  'High mileage (280,429 km), which is reflected in the price. No mechanical issues.',
  E'2007 Mercedes-Benz C180, W204 shape. 1.8L petrol, manual.\n\nAMG Sport Pack, sunroof and leather interior. Drives strong with no issues.\n\nThe mileage is high, which is why the price is what it is, but the car itself is solid. Come drive it and decide. Cash or EFT.',
  'Oshakati', 38000, null, 'offers', 'active', now()
from profiles p where p.is_admin order by p.created_at limit 1
on conflict (id) do nothing;

insert into listing_photos (listing_id, photo_url, photo_path, position)
select 'c1800000-2007-4204-8000-000000000001',
       '/listings/mercedes-c180-w204/' || lpad(n::text, 2, '0') || '.jpg',
       'listings/mercedes-c180-w204/' || lpad(n::text, 2, '0') || '.jpg',
       n - 1
from generate_series(1, 12) n
where not exists (select 1 from listing_photos where listing_id = 'c1800000-2007-4204-8000-000000000001');

-- NaTIS registration status from the certificate
update listings set natis_status = 'used' where id = 'c1800000-2007-4204-8000-000000000001';
