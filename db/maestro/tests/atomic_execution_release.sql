BEGIN;
DO $$
DECLARE t bigint;
BEGIN
 t:=maestro.acquire_registered_lease('release-test','release-agent','release-env',60000);
 IF NOT maestro.register_execution(t,'release-test') THEN RAISE EXCEPTION 'Registration failed'; END IF;
 IF maestro.release_lease(t,'release-test',true) THEN RAISE EXCEPTION 'Legacy bypass'; END IF;
 IF maestro.release_stopped_execution(t,0,'run-release') THEN RAISE EXCEPTION 'Premature release'; END IF;
 IF NOT maestro.transition_execution(t,0,'STARTING',NULL) THEN RAISE EXCEPTION 'Claim failed'; END IF;
 IF NOT maestro.transition_execution(t,1,'RUNNING','run-release') THEN RAISE EXCEPTION 'Start failed'; END IF;
 IF NOT maestro.transition_execution(t,2,'STOPPED','run-release') THEN RAISE EXCEPTION 'Stop failed'; END IF;
 IF maestro.release_stopped_execution(t,2,'run-release') THEN RAISE EXCEPTION 'Stale revision accepted'; END IF;
 IF maestro.release_stopped_execution(t,3,'wrong') THEN RAISE EXCEPTION 'Wrong identity accepted'; END IF;
 IF NOT EXISTS(SELECT 1 FROM maestro.resource_lease WHERE token=t) THEN RAISE EXCEPTION 'Lease lost'; END IF;
 IF NOT maestro.release_stopped_execution(t,3,'run-release') THEN RAISE EXCEPTION 'Release failed'; END IF;
 IF EXISTS(SELECT 1 FROM maestro.resource_lease WHERE token=t) THEN RAISE EXCEPTION 'Lease retained'; END IF;
 IF NOT EXISTS(SELECT 1 FROM maestro.execution_state WHERE token=t AND state='RELEASED' AND revision=4) THEN RAISE EXCEPTION 'State not persisted'; END IF;
 IF maestro.release_stopped_execution(t,3,'run-release') THEN RAISE EXCEPTION 'Replay accepted'; END IF;
 IF maestro.acquire_registered_lease('release-test','release-agent','release-env',60000) IS NULL THEN RAISE EXCEPTION 'Resources unavailable'; END IF;
END $$;
ROLLBACK;
