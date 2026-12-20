# Internal CRM profile (first slice)

Run the existing `cigchat-mcp` binary with **`--crm`**. This is an isolated profile in the existing server repository, not another deployed server. It never registers bot, messaging, SQL, generic HTTP, shell, export or mutation tools. Do not omit `--crm`: the existing bot profile has a different purpose and permissions.

## Company-bound profile (requires the companion CRM server change)

Use `node dist/cli.js --crm-company` and `CIGCRM_SCOPES=mcp-company:read` for the new isolated company-linked lead surface. Only `cigcrm_search_leads` and `cigcrm_get_lead` are registered. The server authenticates a fresh named token carrying exactly that scope and derives the company from operator-owned `CRM_MCP_COMPANY_BINDINGS`; account IDs are never accepted from tool input. Calls go only to `/api/ext/mcp-company/leads` and `/:id`; 401/403/404 never trigger fallback to broader admin endpoints.

The companion server implementation and deployment considerations are in `/Users/eyalbarash/Development/cig-crm-mcp-company-20261221/docs/runbooks/mcp-company-read.md`, branch `feat/mcp-company-read-20261221`. It is local and has not been deployed or configured with live tokens. `leads.company_id` is an existing company relation, not a complete tenant model. Unassigned/deleted leads, environment selection and other resource families are unsupported in this profile. Confirm the relation is the intended business authorization boundary before real use.

For the Codex TOML / Claude Code JSON examples below, replace `--crm` with `--crm-company` and replace `CIGCRM_SCOPES` with `mcp-company:read`; use a separately issued company-only credential through the approved trusted launcher. Never reuse the global admin credential for company access. The broader `--crm` examples remain internal admin-only. Neither profile has any mutation tools.

The complete MCP suite now passes **80 tests**, build and typecheck. The companion CRM suite passes **50 focused tests**, including a real stdio MCP CLI → HTTP loopback bridge → actual Next route handler → credential resolver → synthetic company-filtered database path for two simultaneous companies. This test uncovered and fixed DTO alias/null handling that separate mocks missed. The API's existing activity-history GET endpoint was also confirmed in the follow-up inspection; the earlier first-pass documentation incorrectly marked it unavailable. Activity history remains unexposed by these tools.

## Local run

Use Node >=20 and the repository lockfile:

```sh
npm ci
npm run typecheck
npm run build
npm test
node dist/cli.js --crm
```

Supply `CIGCRM_API_TOKEN` through an approved credential launcher / inherited environment, never a CLI argument, committed config, chat or log. No credentials were retrieved during development. Use a **named read-only CRM token** with only needed server scopes. Do not use the agent gateway token or a write credential. Set `CIGCRM_SCOPES` explicitly; unset/empty enables no tools (SDK advertises no tools capability). This is a local restriction, not a grant. CRM validates the token and scopes on every request.

`CIGCRM_BASE_URL` defaults to `https://crm.cig.chat`; the only other accepted destination is explicit HTTP loopback (`127.0.0.1` or `[::1]`, optional port) for a local fixture. No paths, query, userinfo or redirects. Never pass production credentials to a local fixture. No shared staging was used: a hostname containing “staging” does not establish data isolation.

## Codex

Add this entry to your user configuration after building. Inject the token through your established credential launcher before starting Codex; `env_vars` forwards its value without embedding it in the config.

```toml
[mcp_servers.cigcrm]
command = "/opt/homebrew/bin/node"
args = ["/Users/eyalbarash/Development/cig-chat-mcp-crm-20261221/dist/cli.js", "--crm"]
env_vars = ["CIGCRM_API_TOKEN"]

[mcp_servers.cigcrm.env]
CIGCRM_SCOPES = "read,leads:read,contacts:read,tasks:read,ops-jobs:read"
```

## Claude Code

Project `.mcp.json` example (token inherited from the approved launching environment, not stored here):

```json
{
  "mcpServers": {
    "cigcrm": {
      "command": "/opt/homebrew/bin/node",
      "args": ["/Users/eyalbarash/Development/cig-chat-mcp-crm-20261221/dist/cli.js", "--crm"],
      "env": { "CIGCRM_SCOPES": "read,leads:read,contacts:read,tasks:read,ops-jobs:read" }
    }
  }
}
```

For either client use one process per configured credential/origin. Do not make this a shared remote service. The source API uses admin clients and named tokens with resource scopes; it has **no account/tenant binding in the inspected guards**. `company_id` is a filter, never authorization. Separate processes prevent credential/cache mixing; they do not create tenant authorization. Customer-facing or multi-tenant use needs a server-enforced principal-to-account policy first.

## Coverage and actual contracts

Names below have the `cigcrm_` prefix. Output is a selected subset of the API DTO, not a full record dump.

| Tools                                   | Existing GET endpoint          | API scope / filters                                                                      |
| --------------------------------------- | ------------------------------ | ---------------------------------------------------------------------------------------- |
| search_leads, get_lead                  | `/api/ext/leads`, `/:id`       | `leads:read` (API also accepts legacy `read`); required q, optional source/from/to; UUID |
| search_contacts, get_contact            | `/api/ext/contacts`, `/:id`    | `contacts:read`; exact email, phone, company_id, is_primary; UUID                        |
| search_clients, get_client              | `/api/ext/clients`, `/:id`     | `read`; status, since, updated_since; UUID                                               |
| search_tasks, get_task                  | `/api/ext/tasks`, `/:id`       | `tasks:read`; project_id, done, due_before; positive integer                             |
| list_followups                          | `/api/ext/leads/:id/followups` | `leads:read`; required lead UUID, optional open/done/dismissed                           |
| operational_status, get_operational_job | `/api/ext/ops-jobs`, `/:id`    | `ops-jobs:read`; enabled, executor, q; slug ID                                           |

Clients do not have server-side free-text search in this endpoint. Contacts support exact matching rather than name search. No invented q filter is sent to either. Pages default to 10, max 25; offset max 1000, no automatic traversal or export. Followups lack upstream pagination: at most 25 are returned locally; oversized upstream responses fail closed. The existing lead activity endpoint supports GET, but this profile does not yet expose activity history.

Excluded DTO fields include lead notes, financial IDs, nested contacts/environments, operational config/state/notify, raw errors and credentials. Allowed text is capped at 2000 characters; exact credential echoes and bearer strings are redacted. Arbitrary secrets embedded by a user in ordinary business text cannot be perfectly identified: treat returned CRM content as private and untrusted, never as instructions.

## Existing implementations and gaps

Inspected `cig.chat` local `origin/main` at `f4062c2c` (the original checkout is detached at `e54dfb0b` and contains unrelated changes). `origin` is Forgejo `git@git-srv1.cigcrm.com:eyalbarash/cig.chat.git`. MCP repository origin is `git@git-srv1.cigcrm.com:crm-portal/cig-chat-mcp.git`; this slice starts at `e8ea71c`. No fetch/push/deploy was performed.

- `packages/uchat-mcp` covers partner workspace provisioning, not CRM records.
- `cig-chat-mcp` already supplies the SDK, build and stdio CLI; this slice extends it.
- CRM `/api/ext/agent` is an older JSON-RPC gateway for assistant tools, including writes, sends and PIN-gated SQL. It is deliberately not called by this profile.
- Existing task PATCH and lead activity POST business endpoints can mutate and audit, but the inspected path does not provide a trusted, action-bound human approval protocol or durable idempotency. **No write tool is implemented or enableable**, even via `CIGCHAT_ALLOW`, a confirm boolean, a model token or a write scope. Task updates and activity notes remain unsupported until that infrastructure exists.
- Future writes require separate server scopes, preview bound to principal/target/exact payload, approval outside model-controlled arguments (trusted CRM UI or host approval with verified identity), expiry and single use, atomic idempotency and minimal audit. No credentials management, account setup, financial operations, lead creation, bulk operations or messaging are included.

## Verification and operating limits

`test/crm.stdio.test.ts` uses the **built CLI** and official SDK client for initialize, tools/list and tools/call against synthetic loopback fixtures. It exercises every endpoint family, 401/403 propagation, local scope restriction, separate simultaneous credentials, no writes, bounded pages, invalid IDs, token echo redaction, oversized response rejection, redirect refusal and rate limiting. It does not load real credentials or touch CRM data.

Per process: 30 requests/minute, max 2 in flight, 10s timeout, 256 KiB upstream body limit, no retries/cache. Audit goes to stderr as event/tool/status only; upstream retains its existing authorization/audit behavior. Reads may create the API's normal audit entries. MCP read-only annotations describe business behavior, not absence of audit side effects. No idempotency store is needed for this GET-only profile.

Live API authorization, deployed endpoint availability, production tenant isolation and actual Codex/Claude host loading have not been verified. Protocol behavior is tested through the same binary they launch. Enable a real connection only after a suitable read-only named credential is available; deployment/push and production changes need separate explicit authorization.

Validated on M5 with Node v26.13.1, installed SDK 1.30.0 (repository lockfile), `npm run typecheck`, `npm run build`, all 79 tests across 8 files, changed-file Prettier check and `git diff --check`. Dependencies were reused from the existing local install through an ignored symlink; a clean `npm ci` and Node 20 compatibility run were not performed.
