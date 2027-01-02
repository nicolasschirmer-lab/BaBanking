-- Draft extension; apply after schema-draft.sql in a disposable test database only.
CREATE TABLE qua.evidence (
 tenant_id text NOT NULL, evidence_id text NOT NULL, assessment_id text NOT NULL,
 criterion_id text NOT NULL, pointer text NOT NULL CHECK(length(trim(pointer))>0),
 recorded_by text NOT NULL, recorded_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(tenant_id,evidence_id),
 FOREIGN KEY(tenant_id,assessment_id) REFERENCES qua.assessment
);
CREATE TABLE qua.exception_request (
 tenant_id text NOT NULL, exception_id text NOT NULL, reference_id text NOT NULL, version text NOT NULL,
 artifact_id text NOT NULL, criterion_id text NOT NULL, requested_by text NOT NULL,
 reason text NOT NULL CHECK(length(trim(reason))>0), requested_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(tenant_id,exception_id),
 UNIQUE(tenant_id,exception_id,requested_by),
 FOREIGN KEY(tenant_id,reference_id,version) REFERENCES qua.reference_version
);
CREATE TABLE qua.exception_approval (
 tenant_id text NOT NULL, exception_id text NOT NULL, requested_by text NOT NULL, approved_by text NOT NULL,
 decision text NOT NULL CHECK(decision IN ('APPROVED','REJECTED')),
 decided_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz,
 reason text NOT NULL CHECK(length(trim(reason))>0),
 PRIMARY KEY(tenant_id,exception_id),
 FOREIGN KEY(tenant_id,exception_id,requested_by) REFERENCES qua.exception_request(tenant_id,exception_id,requested_by),
 CHECK(approved_by<>requested_by),
 CHECK((decision='APPROVED' AND expires_at IS NOT NULL AND expires_at>decided_at) OR (decision='REJECTED' AND expires_at IS NULL))
);
DO $$
DECLARE t text;
BEGIN
 FOREACH t IN ARRAY ARRAY['evidence','exception_request','exception_approval'] LOOP
 EXECUTE format('ALTER TABLE qua.%I ENABLE ROW LEVEL SECURITY',t);
 EXECUTE format('ALTER TABLE qua.%I FORCE ROW LEVEL SECURITY',t);
 EXECUTE format('CREATE POLICY tenant_read ON qua.%I FOR SELECT USING (tenant_id = nullif(current_setting(''qua.tenant_id'',true),''''))',t);
 EXECUTE format('CREATE POLICY tenant_insert ON qua.%I FOR INSERT WITH CHECK (tenant_id = nullif(current_setting(''qua.tenant_id'',true),''''))',t);
 END LOOP;
END $$;
REVOKE ALL ON qua.evidence,qua.exception_request,qua.exception_approval FROM PUBLIC;
-- Server must validate criterion membership, protected/eligible status, trusted actor,
-- approval authorization, artifact binding and expiry at evaluation time.
-- Revocation, role grants and transactional audit integration remain pending.
