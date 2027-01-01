BEGIN;
DO $$
DECLARE a bigint; b bigint;
BEGIN
 a:=maestro.acquire_lease('orphan-a','orphan-agent-a','orphan-env-a',1000);
 b:=maestro.acquire_registered_lease('orphan-b','orphan-agent-b','orphan-env-b',1000);
 IF a IS NULL OR b IS NULL THEN RAISE EXCEPTION 'fixture acquisition failed'; END IF;
 IF maestro.register_execution(a,'orphan-a') THEN RAISE EXCEPTION 'Orphan registration accepted'; END IF;
 IF NOT maestro.register_execution(b,'orphan-b') THEN RAISE EXCEPTION 'registration failed'; END IF;
 IF NOT EXISTS(SELECT 1 FROM maestro.orphan_reservations(0,500) WHERE token=a) THEN RAISE EXCEPTION 'missing orphan'; END IF;
 IF EXISTS(SELECT 1 FROM maestro.orphan_reservations(0,500) WHERE token=b) THEN RAISE EXCEPTION 'registered execution included'; END IF;
 IF EXISTS(SELECT 1 FROM maestro.orphan_reservations(a,500) WHERE token<=a) THEN RAISE EXCEPTION 'cursor violated'; END IF;
 IF (SELECT count(*) FROM maestro.orphan_reservations(0,1))>1 THEN RAISE EXCEPTION 'limit violated'; END IF;
 IF NOT EXISTS(SELECT 1 FROM maestro.resource_lease WHERE token=a) THEN RAISE EXCEPTION 'inventory mutated lease'; END IF;
END $$;
SET LOCAL ROLE maestro_execution_controller;
SELECT count(*) FROM maestro.orphan_reservations(0,100);
RESET ROLE;
SET LOCAL ROLE maestro_scheduler;
DO $$ BEGIN
 BEGIN PERFORM maestro.orphan_reservations(0,100); RAISE EXCEPTION 'scheduler unexpectedly authorized'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
ROLLBACK;
