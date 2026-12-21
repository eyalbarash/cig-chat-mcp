# Personal owner profile — bounded local v2

For Eyal personally across the internal CRM; the company/customer profile remains separate. This is not full CRUD. No real key, live configuration, production request/write, push, deployment or Actions was performed.

Use the built binary with `--crm-owner`. It never registers send, approval/execute, delete, workspace, generic SQL/HTTP/shell or company-profile tools. Default configuration exposes only four reads; explicit proposal opt-in exposes nine tools in total.

| Tool                            | Behavior                                                                          |
| ------------------------------- | --------------------------------------------------------------------------------- |
| `cigcrm_get_owner_client`       | Fixed selected client detail                                                      |
| `cigcrm_get_owner_contact`      | Fixed selected contact detail                                                     |
| `cigcrm_get_owner_lead`         | Fixed selected lead detail; deleted leads hidden                                  |
| `cigcrm_client_update_status`   | Proposal state/target/expiry only; historical name covers all supported resources |
| `cigcrm_propose_client_update`  | 4 fields: tax ID, VAT number, website, country                                    |
| `cigcrm_propose_contact_update` | 7 fields: first/last/full name, email, phone, role, company hint                  |
| `cigcrm_propose_lead_update`    | 20 bounded business profile fields; no identity/status/notes                      |
| `cigcrm_propose_client_create`  | Required name plus four client fields; server ID, active, empty notes             |
| `cigcrm_propose_contact_create` | Same seven contact fields; unassigned, non-primary, name/email/phone required     |

Last five require `CIGCRM_WRITES_ENABLED=true`, dedicated explicit `CIGCRM_SCOPES=mcp-owner:read,mcp-owner:propose` and server authorization. Supply `CIGCRM_API_TOKEN` only through the approved trusted launcher, never CLI arguments or committed configuration. Server feature flag, exact named principal, hash-only token registration and exact owner CRM identity are separately required. Local flags confer no server authority.

The returned relative `approval_path` opens the trusted CRM owner session. Only the active configured super_admin can approve the exact resource/operation/target/normalized values and immutable before-state once, within ten minutes. An API key, model, CRM text or Boolean cannot approve. Create IDs are server-assigned once. Changed identity, values, target, resource or operation conflict with the idempotency key. Expired/denied/replayed approvals, stale safety context and changed server authorization fail closed. No automatic retries; `executing`/`execution_uncertain` requires manual reconciliation.

**V1 correction:** client-name UPDATE queues existing Google synchronization, so it is now blocked in all layers and historical pending name updates are denied by migration v2. Required names on client CREATE remain supported; the trigger is UPDATE-only. Lead creation, identity, transitions, notes, contact links/primary, deletes and workspace/external actions remain blocked pending their effect/outbox/domain contracts.

Canonical CRM origin or explicit HTTP loopback fixture only; no redirect following or arbitrary paths. HTTP responses are bounded, rate/concurrency limited, timeout ten seconds; logs expose tool/status only. Company profile remains exactly two read tools even if owner opt-in exists in its environment. Owner reads intentionally span internal companies; company-bound credentials cannot use them.

For local fixture configuration, use args `["ABSOLUTE/dist/cli.js", "--crm-owner"]` in an isolated temporary Codex/Claude config, a synthetic token and loopback base URL. Do not activate a real connection from this example. Earlier actual-host evidence covers company reads only: Codex called a synthetic read, Claude discovered tools but credentials blocked execution. Expanded owner host compatibility and real CRM login remain unverified. The server v3 harness now verifies the actual React owner UI in fresh headless Chrome against a temporary PostgreSQL cluster and loopback API handlers using only fixture authentication, for normal completion and lost completion-status reporting.

Validation: MCP typecheck/build and all 85 tests pass. CRM full TypeScript check and 148 selected tests plus two native-DB/headless-browser runtime cases pass, including built CLI → actual API/auth/domain cores with synthetic DB/session, all 31 update fields, both creates, exact advertised schemas, wrong owner/key/origin, expiry, replay, stale state, uncertain delivery and two-company isolation. Actual migrations and existing trigger bodies were exercised in a disposable Unix-socket-only PostgreSQL cluster. No full Next build or production operation is claimed.

Server worktree: `/Users/eyalbarash/Development/cig-crm-mcp-company-20261221`, branch `feat/mcp-owner-writes-20261221`. Its `docs/runbooks/mcp-owner-writes.md` explains routes, queue/domain transaction boundaries, isolated dependency restoration and remaining gates. `mcp-owner-field-matrix.json` maps all 73 card fields and exact read/create/update coverage. All four migrations must ship with matching app code; old proposal/claim RPCs are revoked in v2. V3 adds payload TTL, persistent idempotency tombstones and a separate owner read-back/acknowledgement flow that never retries or claims uncertain work succeeded. The server runbook mcp-owner-acceptance.md contains exact retention cutoffs, remaining domain gaps and a staging acceptance plan that has not been executed. Actual pg_cron timer execution remains unverified.

Issuance was not executed. The existing script changes server state even with `NO_DEPLOY=1`; do not use it to generate an offline key. Future approved activation must store the token through `creds`, register only its hash, configure dedicated scopes/owner and receive separate deployment authorization.

V4 adds lead plan preference, canonical monthly inquiry range, referral source and guarded win probability (converted leads stay at 100%). The server readiness runbook mcp-owner-readiness.md separates 31 implemented / 26 source-read-only / 10 external-effect-blocked / 6 internal implementation gaps and records the local staging infrastructure findings and exact next authorization package. No extra scopes or tools were added.

An approved disposable native M5 environment is now available through the companion script `scripts/local-owner-fixture.py`. Use its `mcp owner`, `mcp company-a` or `mcp company-b` subcommand as the stdio launcher; it supplies only synthetic credentials and the fixed loopback endpoint. The review/login UI is http://127.0.0.1:4410 while running. The server runbook `mcp-owner-local-environment.md` contains exact start/check/audit/cleanup commands, private credential handling, actual DB-identity and egress checks, and limits. This uses fixture auth and a minimal real PostgreSQL schema, not a complete Supabase Auth/Next deployment or a production key.
