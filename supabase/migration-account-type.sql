-- =============================================
-- Migration: buyer / seller account types
-- Everyone signs up as a buyer; signing up through "Sell your car"
-- (or adding seller details later) makes the account a seller.
-- =============================================

alter table profiles add column if not exists account_type text not null default 'buyer';

alter table profiles drop constraint if exists profiles_account_type_check;
alter table profiles add constraint profiles_account_type_check
  check (account_type in ('buyer', 'seller'));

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
