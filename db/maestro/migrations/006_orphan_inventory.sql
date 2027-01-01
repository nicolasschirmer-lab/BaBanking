BEGIN;
CREATE FUNCTION maestro.orphan_reservations(p_after bigint DEFAULT 0,p_limit integer DEFAULT 100)
RETURNS TABLE(token bigint,work_id text,agent_id text,environment_id text,acquired_at timestamptz,expires_at timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,maestro AS $$
BEGIN
 IF p_after IS NULL OR p_after<0 OR p_limit IS NULL OR p_limit<1 OR p_limit>500 THEN RAISE EXCEPTION 'Invalid orphan page'; END IF;
 RETURN QUERY SELECT l.token,l.work_id,l.agent_id,l.environment_id,l.acquired_at,l.expires_at
 FROM maestro.resource_lease l WHERE l.token>p_after AND NOT EXISTS(SELECT 1 FROM maestro.execution_state e WHERE e.token=l.token)
 ORDER BY l.token LIMIT p_limit;
END $$;
REVOKE ALL ON FUNCTION maestro.orphan_reservations(bigint,integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION maestro.orphan_reservations(bigint,integer) TO maestro_execution_controller;
COMMIT;
