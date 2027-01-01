BEGIN;
CREATE SCHEMA IF NOT EXISTS maestro;
CREATE TABLE maestro.resource_lease (
 token bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 work_id text NOT NULL UNIQUE CHECK(length(trim(work_id))>0),
 agent_id text NOT NULL UNIQUE CHECK(length(trim(agent_id))>0),
 environment_id text NOT NULL UNIQUE CHECK(length(trim(environment_id))>0),
 acquired_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 expires_at timestamptz NOT NULL,
 CHECK(expires_at>acquired_at)
);
CREATE FUNCTION maestro.acquire_lease(p_work text,p_agent text,p_env text,p_ttl_ms integer)
RETURNS bigint LANGUAGE plpgsql SET search_path=pg_catalog,maestro AS $$
DECLARE v_token bigint; v_now timestamptz:=clock_timestamp();
BEGIN
 IF p_ttl_ms IS NULL OR p_ttl_ms<=0 THEN RAISE EXCEPTION 'Invalid lease TTL'; END IF;
 INSERT INTO maestro.resource_lease(work_id,agent_id,environment_id,acquired_at,expires_at)
 VALUES(p_work,p_agent,p_env,v_now,v_now+p_ttl_ms*interval '1 millisecond')
 ON CONFLICT DO NOTHING RETURNING token INTO v_token;
 RETURN v_token;
END $$;
-- Expiration never releases a worker. Only a trusted execution controller may release.
CREATE FUNCTION maestro.release_lease(p_token bigint,p_work text,p_worker_stopped boolean)
RETURNS boolean LANGUAGE plpgsql SET search_path=pg_catalog,maestro AS $$
BEGIN
 IF p_worker_stopped IS DISTINCT FROM true THEN RETURN false; END IF;
 DELETE FROM maestro.resource_lease WHERE token=p_token AND work_id=p_work;
 RETURN FOUND;
END $$;
REVOKE ALL ON SCHEMA maestro FROM PUBLIC;
REVOKE ALL ON TABLE maestro.resource_lease FROM PUBLIC;
REVOKE ALL ON FUNCTION maestro.acquire_lease(text,text,text,integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION maestro.release_lease(bigint,text,boolean) FROM PUBLIC;
COMMIT;
