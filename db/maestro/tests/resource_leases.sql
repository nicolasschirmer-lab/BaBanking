BEGIN;
DO $$
DECLARE t bigint; n bigint;
BEGIN
 t:=maestro.acquire_registered_lease('a','agent1','dev',1000);
 IF t IS NULL THEN RAISE EXCEPTION 'Missing lease'; END IF;
 IF maestro.acquire_registered_lease('b','agent1','rec',1000) IS NOT NULL OR maestro.acquire_registered_lease('b','agent2','dev',1000) IS NOT NULL OR maestro.acquire_registered_lease('a','agent2','rec',1000) IS NOT NULL THEN RAISE EXCEPTION 'Duplicate lease'; END IF;
 n:=maestro.acquire_registered_lease('b','agent2','rec',1000);
 IF n IS NULL THEN RAISE EXCEPTION 'Independent resources blocked'; END IF;
 IF maestro.release_lease(t,'a',false) OR maestro.release_lease(t,'b',true) THEN RAISE EXCEPTION 'Unsafe release'; END IF;
 IF maestro.release_lease(t,'a',true) THEN RAISE EXCEPTION 'Orphan legacy bypass'; END IF;
 IF NOT maestro.register_execution(t,'a') OR NOT maestro.transition_execution(t,0,'STARTING',NULL) OR NOT maestro.transition_execution(t,1,'RUNNING','lease-test-run') OR NOT maestro.transition_execution(t,2,'STOPPED','lease-test-run') OR NOT maestro.release_stopped_execution(t,3,'lease-test-run') THEN RAISE EXCEPTION 'Durable release failed'; END IF;
 n:=maestro.acquire_registered_lease('a','agent1','dev',1000);
 IF n IS NULL OR n=t OR maestro.release_lease(t,'a',true) THEN RAISE EXCEPTION 'Stale token accepted'; END IF;
END $$;
ROLLBACK;
