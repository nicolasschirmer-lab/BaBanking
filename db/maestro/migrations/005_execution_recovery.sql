BEGIN;
CREATE FUNCTION maestro.pending_executions(p_after bigint DEFAULT 0,p_limit integer DEFAULT 100)
RETURNS TABLE(token bigint,work_id text,execution_id text,state text,revision bigint,updated_at timestamptz,lease_present boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,maestro AS $$
BEGIN
 IF p_after IS NULL OR p_after<0 OR p_limit IS NULL OR p_limit<1 OR p_limit>500 THEN RAISE EXCEPTION 'Invalid recovery page'; END IF;
 RETURN QUERY SELECT e.token,e.work_id,e.execution_id,e.state,e.revision,e.updated_at,l.token IS NOT NULL
 FROM maestro.execution_state e LEFT JOIN maestro.resource_lease l ON l.token=e.token AND l.work_id=e.work_id
 WHERE e.token>p_after AND e.state<>'RELEASED' ORDER BY e.token LIMIT p_limit;
END $$;
REVOKE ALL ON FUNCTION maestro.pending_executions(bigint,integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION maestro.pending_executions(bigint,integer) TO maestro_execution_controller;
COMMIT;
