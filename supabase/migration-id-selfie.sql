-- =============================================
-- Selfie with ID verification (2026-12-13)
-- Along with a photo of their ID, members take a selfie so admins can compare the
-- face with the ID photo. Stored as private_documents.doc_type 'selfie'.
-- The app uploads the selfie first and the ID last, so the ID upload (which puts
-- the member in the verification queue) arrives once both are in.
-- Safe to run more than once.
-- =============================================

alter table private_documents drop constraint if exists private_documents_doc_type_check;
alter table private_documents add constraint private_documents_doc_type_check
  check (doc_type in ('registration', 'vehicle_id', 'id_document', 'selfie'));

drop policy if exists "Add own documents" on private_documents;
create policy "Add own documents" on private_documents for insert
  with check (
    owner_id = auth.uid()
    and split_part(file_path, '/', 1) = auth.uid()::text
    and (
      (doc_type in ('id_document', 'selfie') and listing_id is null)
      or (doc_type in ('registration', 'vehicle_id')
          and exists (select 1 from listings l where l.id = listing_id and l.seller_id = auth.uid()))
    )
  );
