BEGIN;
CREATE OR REPLACE FUNCTION maestro.register_execution(p_token bigint,p_work text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,maestro AS $$
BEGIN
 PERFORM 1 FROM maestro.resource_lease WHERE token=p_token AND work_id=p_work FOR UPDATE;
 IF NOT FOUND THEN RETURN false; END IF;
 RETURN EXISTS(SELECT 1 FROM maestro.execution_state WHERE token=p_token AND work_id=p_work AND state='RESERVED' AND revision=0 AND execution_id IS NULL);
END $$;
COMMIT;
