BEGIN;
DO $$
DECLARE t bigint;
BEGIN
 t:=maestro.acquire_registered_lease('execution-test','execution-agent','execution-env',60000);
 IF maestro.register_execution(t,'wrong') THEN RAISE EXCEPTION 'Wrong work accepted'; END IF;
 IF NOT maestro.register_execution(t,'execution-test') THEN RAISE EXCEPTION 'Registration failed'; END IF;
 IF NOT maestro.register_execution(t,'execution-test') THEN RAISE EXCEPTION 'Confirmation not idempotent'; END IF;
 IF maestro.transition_execution(t,0,'RUNNING','run-test') THEN RAISE EXCEPTION 'Illegal transition'; END IF;
 IF NOT maestro.transition_execution(t,0,'STARTING',NULL) THEN RAISE EXCEPTION 'Claim failed'; END IF;
 IF maestro.register_execution(t,'execution-test') THEN RAISE EXCEPTION 'Claimed registration accepted'; END IF;
 IF maestro.transition_execution(t,0,'STARTING',NULL) THEN RAISE EXCEPTION 'Stale claim accepted'; END IF;
 IF maestro.transition_execution(t,1,'RUNNING',NULL) THEN RAISE EXCEPTION 'Missing execution identity accepted'; END IF;
 IF NOT maestro.transition_execution(t,1,'RUNNING','run-test') THEN RAISE EXCEPTION 'Start failed'; END IF;
 IF maestro.transition_execution(t,2,'STOPPED','other-run') THEN RAISE EXCEPTION 'Wrong execution accepted'; END IF;
 IF NOT maestro.transition_execution(t,2,'STOPPING','run-test') THEN RAISE EXCEPTION 'Stopping failed'; END IF;
 IF NOT maestro.transition_execution(t,3,'STOPPED','run-test') THEN RAISE EXCEPTION 'Stop failed'; END IF;
 IF maestro.transition_execution(t,4,'RELEASED',NULL) THEN RAISE EXCEPTION 'Nonatomic release accepted'; END IF;
 IF NOT EXISTS(SELECT 1 FROM maestro.resource_lease WHERE token=t) THEN RAISE EXCEPTION 'Lease lost'; END IF;
END $$;
ROLLBACK;
