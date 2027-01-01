BEGIN;
SET LOCAL ROLE maestro_scheduler;
SELECT maestro.acquire_registered_lease('role-work','role-agent','role-env',1000);
DO $rolecheck$
BEGIN
 BEGIN
 PERFORM maestro.acquire_lease('legacy','legacy','legacy',1000);
 RAISE EXCEPTION 'Scheduler can acquire legacy lease';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN
 PERFORM maestro.release_lease(1,'role-work',true);
 RAISE EXCEPTION 'Scheduler can release';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN
 DELETE FROM maestro.resource_lease;
 RAISE EXCEPTION 'Scheduler can delete';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $rolecheck$;
RESET ROLE;
SET LOCAL ROLE maestro_execution_controller;
DO $$
BEGIN
 BEGIN
 PERFORM maestro.acquire_registered_lease('other','other','other',1000);
 RAISE EXCEPTION 'Controller can acquire';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN
 UPDATE maestro.resource_lease SET work_id='other';
 RAISE EXCEPTION 'Controller can update';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
SELECT token AS lease_token FROM maestro.resource_lease WHERE work_id='role-work' \gset
SET LOCAL ROLE maestro_execution_controller;
SELECT maestro.release_lease(:lease_token,'role-work',true) AS released \gset
\if :released
 SELECT 1/0;
\endif
RESET ROLE;
ROLLBACK;
