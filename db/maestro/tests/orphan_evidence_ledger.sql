BEGIN;
DO $ledger$
DECLARE e bigint; a bigint;
BEGIN
 INSERT INTO maestro.orphan_stop_evidence(issuer,external_id,token,work_id,agent_id,environment_id,execution_id,digest,observed_at,expires_at)
 VALUES ('fixture','proof',9001,'w','a','env','exec',decode(repeat('ab',32),'hex'),now(),now()+interval '1 minute') RETURNING evidence_id INTO e;
 BEGIN
 INSERT INTO maestro.orphan_stop_evidence(issuer,external_id,token,work_id,agent_id,environment_id,execution_id,digest,observed_at,expires_at)
 SELECT issuer,external_id,token,work_id,agent_id,environment_id,execution_id,digest,observed_at,expires_at FROM maestro.orphan_stop_evidence WHERE evidence_id=e;
 RAISE EXCEPTION 'replay accepted'; EXCEPTION WHEN unique_violation THEN NULL; END;
 BEGIN
 INSERT INTO maestro.orphan_release_approval(evidence_id,token,approver,expires_at) VALUES(e,9002,'fixture',now()+interval '1 minute');
 RAISE EXCEPTION 'wrong token accepted'; EXCEPTION WHEN foreign_key_violation THEN NULL; END;
 BEGIN
 INSERT INTO maestro.orphan_release_approval(evidence_id,token,approver,expires_at) VALUES(e,9001,'fixture',now()-interval '1 minute');
 RAISE EXCEPTION 'invalid expiry accepted'; EXCEPTION WHEN check_violation THEN NULL; END;
 INSERT INTO maestro.orphan_release_approval(evidence_id,token,approver,expires_at) VALUES(e,9001,'fixture',now()+interval '1 minute') RETURNING approval_id INTO a;
 INSERT INTO maestro.orphan_resolution(token,approval_id) VALUES(9001,a);
 BEGIN
 INSERT INTO maestro.orphan_resolution(token,approval_id) VALUES(9001,a);
 RAISE EXCEPTION 'duplicate resolution accepted'; EXCEPTION WHEN unique_violation THEN NULL; END;
 IF EXISTS(SELECT 1 FROM unnest(ARRAY['maestro_scheduler','maestro_execution_controller','maestro_function_owner']) r CROSS JOIN unnest(ARRAY['orphan_stop_evidence','orphan_release_approval','orphan_resolution']) t CROSS JOIN unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE']) p WHERE has_table_privilege(r,'maestro.'||t,p)) THEN RAISE EXCEPTION 'unexpected runtime privilege'; END IF;
END
$ledger$;
ROLLBACK;
