-- Removes the demo seller and the 6 demo listings created by demo-seed.sql.
-- Deleting the user cascades to the profile, listings, photos, bids and chats.
delete from auth.users where id = '00000000-0000-4000-8000-00000000d3e0';
