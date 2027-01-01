BEGIN;
CREATE OR REPLACE FUNCTION maestro.release_lease(p_token bigint,p_work text,p_worker_stopped boolean)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,maestro AS $$
BEGIN
 -- No caller-supplied boolean can authorize resource release.
 RETURN false;
END $$;
REVOKE ALL ON FUNCTION maestro.release_lease(bigint,text,boolean) FROM PUBLIC;
COMMIT;
