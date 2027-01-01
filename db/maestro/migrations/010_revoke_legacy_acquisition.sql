BEGIN;
REVOKE ALL ON FUNCTION maestro.acquire_lease(text,text,text,integer) FROM PUBLIC,maestro_scheduler,maestro_execution_controller;
COMMIT;
