BEGIN;
CREATE FUNCTION maestro.release_stopped_execution(p_token bigint,p_revision bigint,p_execution text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,maestro AS $$
DECLARE v_work text;
BEGIN
 IF p_execution IS NULL OR length(trim(p_execution))=0 THEN RETURN false; END IF;
 SELECT work_id INTO v_work FROM maestro.resource_lease WHERE token=p_token FOR UPDATE;
 IF NOT FOUND THEN RETURN false; END IF;
 UPDATE maestro.execution_state SET state='RELEASED',revision=revision+1,updated_at=clock_timestamp()
 WHERE token=p_token AND work_id=v_work AND revision=p_revision AND state='STOPPED' AND execution_id=p_execution;
 IF NOT FOUND THEN RETURN false; END IF;
 DELETE FROM maestro.resource_lease WHERE token=p_token AND work_id=v_work;
 IF NOT FOUND THEN RAISE EXCEPTION 'Lease disappeared during release'; END IF;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION maestro.release_stopped_execution(bigint,bigint,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION maestro.release_stopped_execution(bigint,bigint,text) TO maestro_execution_controller;
-- Legacy release remains available for unregistered reservations only.
CREATE OR REPLACE FUNCTION maestro.release_lease(p_token bigint,p_work text,p_worker_stopped boolean)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,maestro AS $$
BEGIN
 IF p_worker_stopped IS DISTINCT FROM true THEN RETURN false; END IF;
 PERFORM 1 FROM maestro.resource_lease WHERE token=p_token AND work_id=p_work FOR UPDATE;
 IF NOT FOUND THEN RETURN false; END IF;
 IF EXISTS(SELECT 1 FROM maestro.execution_state WHERE token=p_token) THEN RETURN false; END IF;
 DELETE FROM maestro.resource_lease WHERE token=p_token AND work_id=p_work;
 RETURN FOUND;
END $$;
COMMIT;
