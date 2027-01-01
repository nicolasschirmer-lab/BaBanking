BEGIN;
CREATE FUNCTION maestro.acquire_registered_lease(p_work text,p_agent text,p_env text,p_ttl_ms integer)
RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,maestro AS $$
DECLARE v_token bigint;
BEGIN
 v_token:=maestro.acquire_lease(p_work,p_agent,p_env,p_ttl_ms);
 IF v_token IS NULL THEN RETURN NULL; END IF;
 INSERT INTO maestro.execution_state(token,work_id) VALUES(v_token,p_work);
 RETURN v_token;
END $$;
REVOKE ALL ON FUNCTION maestro.acquire_registered_lease(text,text,text,integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION maestro.acquire_registered_lease(text,text,text,integer) TO maestro_scheduler;
-- Legacy acquisition remains during adapter migration; revoke before production.
COMMIT;
