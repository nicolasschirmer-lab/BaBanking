BEGIN;
DO $ownercheck$
DECLARE r pg_roles%ROWTYPE;
BEGIN
 SELECT * INTO STRICT r FROM pg_roles WHERE rolname='maestro_function_owner';
 IF r.rolcanlogin OR r.rolsuper OR r.rolcreatedb OR r.rolcreaterole OR r.rolreplication OR r.rolbypassrls OR r.rolinherit THEN RAISE EXCEPTION 'Unsafe owner role'; END IF;
 IF (SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='maestro' AND p.prosecdef AND p.proowner=r.oid)=8 IS NOT TRUE THEN RAISE EXCEPTION 'Unexpected function ownership'; END IF;
 IF EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='maestro' AND p.prosecdef AND p.proowner<>r.oid) THEN RAISE EXCEPTION 'Privileged function owner'; END IF;
 IF has_schema_privilege(r.oid,'maestro','CREATE') OR has_table_privilege(r.oid,'maestro.execution_state','DELETE') OR has_table_privilege(r.oid,'maestro.resource_lease','TRUNCATE') THEN RAISE EXCEPTION 'Excess owner privileges'; END IF;
 IF pg_has_role('maestro_scheduler',r.oid,'MEMBER') OR pg_has_role('maestro_execution_controller',r.oid,'MEMBER') THEN RAISE EXCEPTION 'Runtime can assume owner'; END IF;
END $ownercheck$;
SET LOCAL ROLE maestro_function_owner;
DO $deny$
BEGIN
 BEGIN
 CREATE TABLE maestro.owner_probe(id integer);
 RAISE EXCEPTION 'Owner can create objects';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN
 DELETE FROM maestro.execution_state;
 RAISE EXCEPTION 'Owner can delete execution history';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $deny$;
RESET ROLE;
ROLLBACK;
