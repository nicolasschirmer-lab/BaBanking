BEGIN;
-- Storage foundation only: no runtime grants and no release function.
CREATE TABLE maestro.orphan_stop_evidence (
 evidence_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 issuer text NOT NULL CHECK (btrim(issuer) <> ''),
 external_id text NOT NULL CHECK (btrim(external_id) <> ''),
 token bigint NOT NULL CHECK (token > 0),
 work_id text NOT NULL CHECK (btrim(work_id) <> ''),
 agent_id text NOT NULL CHECK (btrim(agent_id) <> ''),
 environment_id text NOT NULL CHECK (btrim(environment_id) <> ''),
 execution_id text NOT NULL CHECK (btrim(execution_id) <> ''),
 digest bytea NOT NULL CHECK (octet_length(digest)=32),
 observed_at timestamptz NOT NULL,
 expires_at timestamptz NOT NULL CHECK (expires_at > observed_at),
 recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 UNIQUE (issuer,external_id),
 UNIQUE (evidence_id,token)
);
CREATE TABLE maestro.orphan_release_approval (
 approval_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 evidence_id bigint NOT NULL,
 token bigint NOT NULL,
 approver text NOT NULL CHECK (btrim(approver) <> ''),
 approved_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 expires_at timestamptz NOT NULL CHECK (expires_at > approved_at),
 FOREIGN KEY (evidence_id,token) REFERENCES maestro.orphan_stop_evidence(evidence_id,token),
 UNIQUE (approval_id,token)
);
CREATE TABLE maestro.orphan_resolution (
 token bigint PRIMARY KEY,
 approval_id bigint NOT NULL UNIQUE,
 resolved_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 FOREIGN KEY (approval_id,token) REFERENCES maestro.orphan_release_approval(approval_id,token)
);
REVOKE ALL ON maestro.orphan_stop_evidence,maestro.orphan_release_approval,maestro.orphan_resolution FROM PUBLIC,maestro_scheduler,maestro_execution_controller,maestro_function_owner;
COMMIT;
