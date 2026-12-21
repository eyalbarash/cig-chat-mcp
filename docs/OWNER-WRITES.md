# Personal owner profile — local first write slice

This is Eyal's personal admin profile, not the company/customer profile. It is **not full CRUD yet**. No real key, live server configuration, production call, live business write, push, deployment or Actions has been performed.

Run the built binary with **`--crm-owner`**. It never registers bot/send tools, company-read tools, generic SQL/HTTP/shell, approval or execution tools. Dedicated server-side identity and scopes are required; changing local flags alone grants no authority.

| Tool                           | Behavior                                                                                                                      |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| `cigcrm_get_owner_client`      | GET selected client fields: id, name, website, country_code.                                                                  |
| `cigcrm_client_update_status`  | GET a proposal's state; does not expose stored preview values.                                                                |
| `cigcrm_propose_client_update` | Explicit opt-in only: submits an idempotent proposal to update name, website or country_code. It does not change the company. |

`CIGCRM_API_TOKEN` is supplied via the approved trusted launcher, never CLI arguments or committed config. Use a future dedicated named principal with exactly `mcp-owner:read,mcp-owner:propose`, not a global admin/legacy credential. `CIGCRM_SCOPES` must explicitly select only those scopes. Proposal registration additionally requires **`CIGCRM_WRITES_ENABLED=true`**; by default only selected read tools can be exposed. The server separately requires its own default-off feature flag, exact named principal and exact owner user identity.

The returned `approval_path` is a relative path on the trusted CRM. The owner reviews the exact before/after values and target in an authenticated CRM session and approves once. The API key and the model cannot approve. No approval Boolean, CRM text, credential hint or caller-selected actor ID enables execution. Missing/invalid/expired approval, changed values, role preview, wrong owner, access-link identity, replay and mismatched idempotency intents fail closed. There are no automatic request retries. `executing` / `execution_uncertain` require manual reconciliation before another proposal is created.

URLs are restricted to the canonical CRM origin or an explicit HTTP loopback fixture, without redirects or arbitrary paths. The client bounds responses, rate and concurrency; timeout is 10 seconds. Logs contain tool/status only. The company profile remains exactly its two read tools even if this profile's opt-in flag exists in its environment.

For local fixture configuration, adapt the existing Codex or Claude Code entry to args `["ABSOLUTE/dist/cli.js", "--crm-owner"]`, inherit only the synthetic test token, set `CIGCRM_SCOPES=mcp-owner:read,mcp-owner:propose`, and opt into proposals only against the loopback fixture. Do not activate a real connection from this example. Actual-host compatibility for this new profile has not been tested; the earlier app-server/Claude discovery evidence was for the company-read profile.

Companion server branch: `feat/mcp-owner-writes-20261221`, worktree `/Users/eyalbarash/Development/cig-crm-mcp-company-20261221`. Read its `docs/runbooks/mcp-owner-writes.md` and `mcp-owner-field-matrix.json` for the 73-field/action matrix, migration/owner UI, limits and continuation plan. Only 3 client fields are writable via the new approval flow; contacts, leads, other client fields, creation/deletion and environments remain inaccessible until their domain effect/approval contracts are implemented and tested.

Validation: MCP build/typecheck and **84 tests**; the CRM's selected **45 tests** include built CLI → real HTTP handlers → dedicated identity → synthetic owner approval → existing domain core → updated snapshot/status, plus UI escaping, revocation, stale previews, uncertain finalization and company-profile isolation. The actual migration also passed concurrent claim/idempotency and role-denial tests in a disposable Unix-socket-only PostgreSQL cluster. Full Next build, real browser auth and production operation remain unverified. See the server runbook for the three local dependency blockers.

The existing token-issuance script changes server state even with `NO_DEPLOY=1`. It has not been run and must not be used as an offline key generator. Key issuance/activation, migration rollout and deployment need separate explicit authorization after the remaining checks.
