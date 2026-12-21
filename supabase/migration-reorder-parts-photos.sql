-- Let a parts seller (and admins) choose the photo order and cover photo of a parts listing.
-- The photo with the lowest position is the cover on the Parts page.
--
-- Usage from the app: supabase.rpc('reorder_parts_photos', { p_listing: id, p_photo_ids: [...] })
-- p_photo_ids is the full list of the listing's photo ids in the new order.

create or replace function reorder_parts_photos(p_listing uuid, p_photo_ids uuid[])
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  if not (
    is_admin()
    or exists (select 1 from parts_listings where id = p_listing and seller_id = auth.uid())
  ) then
    raise exception 'Not allowed to reorder photos on this listing';
  end if;

  -- Must be exactly this listing's photos, each once
  if (select count(*) from parts_photos where listing_id = p_listing) <> coalesce(array_length(p_photo_ids, 1), 0)
     or (select count(distinct x) from unnest(p_photo_ids) x) <> coalesce(array_length(p_photo_ids, 1), 0)
     or exists (
       select 1 from unnest(p_photo_ids) x
       where not exists (select 1 from parts_photos where id = x and listing_id = p_listing)
     ) then
    raise exception 'Photo list does not match this listing';
  end if;

  update parts_photos pp
  set position = o.ord - 1
  from unnest(p_photo_ids) with ordinality as o(photo_id, ord)
  where pp.id = o.photo_id and pp.listing_id = p_listing;
end;
$$;

revoke all on function reorder_parts_photos(uuid, uuid[]) from public, anon;
grant execute on function reorder_parts_photos(uuid, uuid[]) to authenticated;
