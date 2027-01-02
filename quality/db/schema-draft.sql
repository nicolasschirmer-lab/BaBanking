-- Draft schema, not a deployed migration. Requires dedicated non-owner application role.
CREATE SCHEMA qua;
CREATE TABLE qua.reference_version (
 tenant_id text NOT NULL, reference_id text NOT NULL, version text NOT NULL,
 snapshot jsonb NOT NULL CHECK (jsonb_typeof(snapshot)='object'),
 published_at timestamptz NOT NULL DEFAULT now(), published_by text NOT NULL,
 PRIMARY KEY (tenant_id,reference_id,version)
);
CREATE TABLE qua.assessment (
 tenant_id text NOT NULL, assessment_id text NOT NULL, reference_id text NOT NULL, version text NOT NULL,
 artifact_id text NOT NULL, actor_id text NOT NULL, assessed_at timestamptz NOT NULL DEFAULT now(),
 decision text NOT NULL CHECK (decision IN ('BLOCKED','CRITERIA_SATISFIED')),
 result jsonb NOT NULL CHECK (jsonb_typeof(result)='object'),
 PRIMARY KEY (tenant_id,assessment_id),
 FOREIGN KEY (tenant_id,reference_id,version) REFERENCES qua.reference_version
);
CREATE TABLE qua.audit_event (
 tenant_id text NOT NULL, event_id text NOT NULL, reference_id text NOT NULL, version text NOT NULL,
 artifact_id text NOT NULL, actor_id text NOT NULL, action text NOT NULL CHECK(action IN ('REFERENCE_PUBLISHED','ASSESSMENT_RECORDED','EXCEPTION_REQUESTED','EXCEPTION_APPROVED','EXCEPTION_REJECTED','VERSION_MIGRATED')),
 occurred_at timestamptz NOT NULL DEFAULT now(), decision_id text NOT NULL,
 sequence bigint NOT NULL CHECK(sequence>0),
 PRIMARY KEY(tenant_id,event_id), UNIQUE(tenant_id,sequence),
 FOREIGN KEY(tenant_id,reference_id,version) REFERENCES qua.reference_version
);
-- Trusted server must set tenant context transaction-locally after authorization.
-- Custom GUC alone is not an authentication boundary.
DO $$
DECLARE t text;
BEGIN
 FOREACH t IN ARRAY ARRAY['reference_version','assessment','audit_event'] LOOP
 EXECUTE format('ALTER TABLE qua.%I ENABLE ROW LEVEL SECURITY',t);
 EXECUTE format('ALTER TABLE qua.%I FORCE ROW LEVEL SECURITY',t);
 EXECUTE format('CREATE POLICY tenant_read ON qua.%I FOR SELECT USING (tenant_id = nullif(current_setting(''qua.tenant_id'',true),''''))',t);
 EXECUTE format('CREATE POLICY tenant_insert ON qua.%I FOR INSERT WITH CHECK (tenant_id = nullif(current_setting(''qua.tenant_id'',true),''''))',t);
 END LOOP;
END $$;
REVOKE ALL ON SCHEMA qua FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA qua FROM PUBLIC;
-- Explicit role grants, transactional sequence allocation, immutable owner controls,
-- evidence/exception tables and real PostgreSQL integration tests are follow-up work.
