BEGIN;
DO $$
DECLARE t bigint;
BEGIN
 t:=maestro.acquire_registered_lease('atomic-a','atomic-agent','atomic-env',1000);
 IF t IS NULL THEN RAISE EXCEPTION 'Missing reservation'; END IF;
 IF NOT EXISTS(SELECT 1 FROM maestro.execution_state WHERE token=t AND work_id='atomic-a' AND state='RESERVED' AND revision=0) THEN RAISE EXCEPTION 'Missing initial state'; END IF;
 IF maestro.acquire_registered_lease('atomic-b','atomic-agent','atomic-env-b',1000) IS NOT NULL THEN RAISE EXCEPTION 'Conflict accepted'; END IF;
 IF EXISTS(SELECT 1 FROM maestro.execution_state WHERE work_id='atomic-b') THEN RAISE EXCEPTION 'Phantom state'; END IF;
 BEGIN
  PERFORM maestro.acquire_registered_lease('atomic-rollback','atomic-agent-r','atomic-env-r',1000);
  RAISE EXCEPTION 'rollback probe' USING ERRCODE='P1234';
 EXCEPTION WHEN SQLSTATE 'P1234' THEN NULL;
 END;
 IF EXISTS(SELECT 1 FROM maestro.resource_lease WHERE work_id='atomic-rollback') OR EXISTS(SELECT 1 FROM maestro.execution_state WHERE work_id='atomic-rollback') THEN RAISE EXCEPTION 'Partial rollback'; END IF;
END $$;
SET LOCAL ROLE maestro_scheduler;
SELECT maestro.acquire_registered_lease('atomic-role','atomic-agent-role','atomic-env-role',1000);
RESET ROLE;
SET LOCAL ROLE maestro_execution_controller;
DO $$ BEGIN
 BEGIN PERFORM maestro.acquire_registered_lease('denied','denied','denied',1000); RAISE EXCEPTION 'Controller can acquire'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
ROLLBACK;
