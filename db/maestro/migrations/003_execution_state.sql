BEGIN;
CREATE TABLE maestro.execution_state (
 token bigint PRIMARY KEY,
 work_id text NOT NULL,
 execution_id text UNIQUE,
 state text NOT NULL DEFAULT 'RESERVED' CHECK(state IN ('RESERVED','STARTING','RUNNING','STOPPING','STOPPED','RELEASED','RECONCILIATION_REQUIRED')),
 revision bigint NOT NULL DEFAULT 0,
 updated_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
REVOKE ALL ON maestro.execution_state FROM PUBLIC,maestro_scheduler,maestro_execution_controller;
CREATE FUNCTION maestro.register_execution(p_token bigint,p_work text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,maestro AS $$
BEGIN
 PERFORM 1 FROM maestro.resource_lease WHERE token=p_token AND work_id=p_work FOR UPDATE;
 IF NOT FOUND THEN RETURN false; END IF;
 INSERT INTO maestro.execution_state(token,work_id) VALUES(p_token,p_work) ON CONFLICT DO NOTHING;
 RETURN FOUND;
END $$;
CREATE FUNCTION maestro.transition_execution(p_token bigint,p_revision bigint,p_next text,p_execution text DEFAULT NULL) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,maestro AS $$
BEGIN
 UPDATE maestro.execution_state SET state=p_next,revision=revision+1,updated_at=clock_timestamp(),execution_id=coalesce(execution_id,p_execution)
 WHERE token=p_token AND revision=p_revision
 AND (p_execution IS NULL OR execution_id IS NULL OR execution_id=p_execution)
 AND (p_next<>'RUNNING' OR coalesce(execution_id,p_execution) IS NOT NULL)
 AND ((state='RESERVED' AND p_next='STARTING') OR (state='STARTING' AND p_next='RUNNING') OR (state='RUNNING' AND p_next IN ('STOPPING','STOPPED')) OR (state='STOPPING' AND p_next='STOPPED') OR (state IN ('RESERVED','STARTING','RUNNING','STOPPING','STOPPED') AND p_next='RECONCILIATION_REQUIRED'));
 RETURN FOUND;
END $$;
REVOKE ALL ON FUNCTION maestro.register_execution(bigint,text),maestro.transition_execution(bigint,bigint,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION maestro.register_execution(bigint,text),maestro.transition_execution(bigint,bigint,text,text) TO maestro_execution_controller;
COMMIT;
