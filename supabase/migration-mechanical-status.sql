-- =============================================
-- Migration: add "mechanical" vehicle status (breakdown / mechanical issues)
-- Run after migration-trust-growth.sql. Safe to run more than once.
-- =============================================

alter table listings drop constraint if exists listings_vehicle_status_check;
alter table listings add constraint listings_vehicle_status_check
  check (vehicle_status in ('used', 'rebuilt', 'accident_damaged', 'mechanical'));

alter table saved_searches drop constraint if exists saved_searches_vehicle_status_check;
alter table saved_searches add constraint saved_searches_vehicle_status_check
  check (vehicle_status is null or vehicle_status in ('used', 'rebuilt', 'accident_damaged', 'mechanical'));
