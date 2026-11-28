-- =============================================
-- Migration: write-off status for accident-damaged and rebuilt cars
--   not_written_off = still has its normal registration
--   repairable      = insurance write-off that may be rebuilt and re-registered
--   parts_only      = insurance write-off for parts / scrap only
--   unknown         = seller is not sure
-- Safe to run more than once.
-- =============================================

alter table listings add column if not exists writeoff_status text;
alter table listings drop constraint if exists listings_writeoff_status_check;
alter table listings add constraint listings_writeoff_status_check
  check (writeoff_status is null or writeoff_status in ('not_written_off', 'repairable', 'parts_only', 'unknown'));
