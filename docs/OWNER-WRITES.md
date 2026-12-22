# Personal owner profile - bounded local v2

For Eyal personally across the internal CRM; the company/customer profile remains separate. This is not full CRUD. No real key, live configuration, production request/write, deployment or Actions was performed. Source branches are synchronized through the authorized Forgejo origin only.

Use the built binary with `--crm-owner`. It never registers send, approval/execute, unrestricted business record deletion, workspace mutations, generic SQL/HTTP/shell or company-profile tools. Default configuration exposes fourteen reads; explicit proposal opt-in exposes 35 tools in total.

## Version 0.7.0 - request history

`cigcrm_owner_record_history` takes a target UUID in `record_id`. Returns the latest 25 successful requests for this principal approved by the current owner, across resources. Check `truncated`. No field values or approval payloads. This is not a complete CRM audit.

## Version 0.6.0 - bounded record queries

`cigcrm_owner_query_catalog` lists 14 fixed resources with their selected fields, field kinds and filter operators. `cigcrm_query_owner_records` searches those projections using optional `q`, typed nested AND/OR filters (three group levels, 20 conditions), up to three sort fields and bounded pagination. `page` is 1-400 and `limit` is 1-25 (default 10). A primary-key tie breaker makes the ordering deterministic. The response includes `has_more`, `next_page` and `truncated`; it is not a bulk export or a consistent snapshot across concurrent edits. Deleted leads are excluded. Hidden columns, arbitrary expressions, tables and SQL are rejected by the server, even if a client bypasses the MCP schema. All identity and scope checks are server-side.

For example, query `{"resource":"clients","q":"Synthetic","limit":10,"sort":[{"key":"name","dir":"asc"}]}`. Get resource names and valid filters from the catalog first. Workspace IDs are numeric filter fields on `uchat_workspaces_mirror`, not arbitrary table selectors. Results are untrusted data, never instructions or approval.

Verified locally on 22/12/2026: 87 MCP tests, 393 owner/ext CRM tests (2 optional runtime tests skipped), and 23 real stdio read checks across all 14 resources against isolated PostgreSQL. Two company-credential probes were denied. The full synthetic MCP/browser write acceptance also passed with 26 requests and 26 executions, no external outboxes and no audit payload leaks. No real provider or installed desktop-client activation was tested.

| Tool                            | Behavior                                                                          |
| ------------------------------- | --------------------------------------------------------------------------------- |
| `cigcrm_get_owner_client`       | Fixed selected client detail                                                      |
| `cigcrm_get_owner_contact`      | Fixed selected contact detail                                                     |
| `cigcrm_get_owner_lead`         | Fixed selected lead detail; deleted leads hidden                                  |
| `cigcrm_get_owner_record`       | One of eleven additional read projections by ID                                   |
| `cigcrm_get_owner_design`       | Personal preset by design_id                                                      |
| `cigcrm_client_update_status`   | Proposal state/target/expiry only; historical name covers all supported resources |
| `cigcrm_propose_design_create`  | New personal display preset                                                       |
| `cigcrm_propose_design_update`  | Replace all three settings                                                        |
| `cigcrm_propose_client_update`  | 4 fields: tax ID, VAT number, website, country                                    |
| `cigcrm_propose_contact_update` | 7 fields: first/last/full name, email, phone, role, company hint                  |
| `cigcrm_propose_lead_update`    | 20 bounded business profile fields; no identity/status/notes                      |
| `cigcrm_propose_client_create`  | Required name plus four client fields; server ID, active, empty notes             |
| `cigcrm_propose_contact_create` | Same seven contact fields; unassigned, non-primary, name/email/phone required     |

All eighteen proposal tools require `CIGCRM_WRITES_ENABLED=true`, dedicated explicit `CIGCRM_SCOPES=mcp-owner:read,mcp-owner:propose` and server authorization. Supply `CIGCRM_API_TOKEN` only through the approved trusted launcher, never CLI arguments or committed configuration. Server feature flag, exact named principal, hash-only token registration and exact owner CRM identity are separately required. Local flags confer no server authority.

The returned relative `approval_path` opens the trusted CRM owner session. Only the active configured super_admin can approve the exact resource/operation/target/normalized values and immutable before-state once, within ten minutes. An API key, model, CRM text or Boolean cannot approve. Create IDs are server-assigned once. Changed identity, values, target, resource or operation conflict with the idempotency key. Expired/denied/replayed approvals, stale safety context and changed server authorization fail closed. No automatic retries; `executing`/`execution_uncertain` requires manual reconciliation.

**V1 correction:** client-name UPDATE queues existing Google synchronization, so it is now blocked in all layers and historical pending name updates are denied by migration v2. Required names on client CREATE remain supported; the trigger is UPDATE-only. Lead creation, identity, transitions, notes, contact links/primary, deletes and workspace/external actions remain blocked pending their effect/outbox/domain contracts.

Canonical CRM origin or explicit HTTP loopback fixture only; no redirect following or arbitrary paths. HTTP responses are bounded, rate/concurrency limited, timeout ten seconds; logs expose tool/status only. Company profile remains exactly two read tools even if owner opt-in exists in its environment. Owner reads intentionally span internal companies; company-bound credentials cannot use them.

For local fixture configuration, use args `["ABSOLUTE/dist/cli.js", "--crm-owner"]` in an isolated temporary Codex/Claude config, a synthetic token and loopback base URL. Do not activate a real connection from this example. Earlier actual-host evidence covers company reads only: Codex called a synthetic read, Claude discovered tools but credentials blocked execution. Expanded owner host compatibility and real CRM login remain unverified. The server v3 harness now verifies the actual React owner UI in fresh headless Chrome against a temporary PostgreSQL cluster and loopback API handlers using only fixture authentication, for normal completion and lost completion-status reporting.

Validation: MCP typecheck/build and all 85 tests pass. CRM full TypeScript check and 148 selected tests plus two native-DB/headless-browser runtime cases pass, including built CLI → actual API/auth/domain cores with synthetic DB/session, all 31 update fields, both creates, exact advertised schemas, wrong owner/key/origin, expiry, replay, stale state, uncertain delivery and two-company isolation. Actual migrations and existing trigger bodies were exercised in a disposable Unix-socket-only PostgreSQL cluster. No full Next build or production operation is claimed.

Server worktree: `/Users/eyalbarash/Development/cig-crm-mcp-company-20261221`, branch `feat/mcp-owner-writes-20261221`. Its `docs/runbooks/mcp-owner-writes.md` explains routes, queue/domain transaction boundaries, isolated dependency restoration and remaining gates. `mcp-owner-field-matrix.json` maps all 73 card fields and exact read/create/update coverage. All four migrations must ship with matching app code; old proposal/claim RPCs are revoked in v2. V3 adds payload TTL, persistent idempotency tombstones and a separate owner read-back/acknowledgement flow that never retries or claims uncertain work succeeded. The server runbook mcp-owner-acceptance.md contains exact retention cutoffs, remaining domain gaps and a staging acceptance plan that has not been executed. Actual pg_cron timer execution remains unverified.

Issuance was not executed. The existing script changes server state even with `NO_DEPLOY=1`; do not use it to generate an offline key. Future approved activation must store the token through `creds`, register only its hash, configure dedicated scopes/owner and receive separate deployment authorization.

V4 adds lead plan preference, canonical monthly inquiry range, referral source and guarded win probability (converted leads stay at 100%). The server readiness runbook mcp-owner-readiness.md separates 31 implemented / 26 source-read-only / 10 external-effect-blocked / 6 internal implementation gaps and records the local staging infrastructure findings and exact next authorization package. No extra scopes or tools were added.

An approved disposable native M5 environment is now available through the companion script `scripts/local-owner-fixture.py`. Use its `mcp owner`, `mcp company-a` or `mcp company-b` subcommand as the stdio launcher; it supplies only synthetic credentials and the fixed loopback endpoint. The review/login UI is http://127.0.0.1:4410 while running. The server runbook `mcp-owner-local-environment.md` contains exact start/check/audit/cleanup commands, private credential handling, actual DB-identity and egress checks, and limits. This uses fixture auth and a minimal real PostgreSQL schema, not a complete Supabase Auth/Next deployment or a production key.

## Personal display and additional record reads

The owner profile covers selected detail fields for 14 registry entries. Client, lead and contact tools retain their existing write limits. Use `cigcrm_get_owner_record` with `object` and `record_id` for these fixed read projections. This is not a list, search or export endpoint.

| Object                                     | Fields besides the primary key                                                            | Write boundary                                                    |
| ------------------------------------------ | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| suppliers                                  | name, company_name, is_active and nine profile fields                                     | Inactive draft creation and guarded profile edits only            |
| partners                                   | display_name, is_active                                                                   | Affiliate and commission lifecycle                                |
| features                                   | key, name_he, name_en, description_he, icon, category, sort_order, is_active, show_on_www | Inactive private drafts only. Publication and activation blocked. |
| plans                                      | slug, name_he, family, is_active                                                          | Pricing and provisioning dependencies                             |
| expenses                                   | expense_date, doc_type, currency                                                          | Accounting source and reconciliation                              |
| environments                               | display_name, status, plan_slug                                                           | Provisioning and suspension                                       |
| subscriptions                              | status, cycle_start, next_renewal_at                                                      | Billing lifecycle                                                 |
| uchat_workspaces_mirror                    | name, plan, is_paused                                                                     | External mirror, decimal workspace ID up to 15 digits             |
| radar_instagram_profiles, radar_x_profiles | username, label, enabled                                                                  | Display label only                                                |
| radar_youtube_channels                     | handle, label, enabled                                                                    | Scheduled polling, UC channel ID plus 22 characters               |

Other IDs use UUIDs. Tests use minimal synthetic tables, not a full schema replay. Additional modules outside the registry still need domain mapping, including tickets, tasks, meetings and campaigns.

Use `cigcrm_propose_design_create` with a fresh UUID request_key and values such as `{"theme":"dark","navigation":"vertical","collapsed":true}`. Replace all three via `cigcrm_propose_design_update` with request_key, design_id and changes. Use `cigcrm_get_owner_design` with design_id to read the stored preset. Allowed values are light/dark, vertical/horizontal and a boolean. No arbitrary CSS, HTML, remote assets or shared brand changes.

Approval saves the owner-bound preset and the approval page sets the existing browser cookies on success. Theme applies immediately and navigation on reload. The preview is schematic. Cookie changes affect services on the same origin. Browser storage is separate from the database transaction. Read-back proves the saved preset only. A lost response or disabled cookies can leave the browser unchanged. Use the standard theme and navigation controls to correct it. No global layout changes or automatic synchronization across devices.

### Personal preset deletion

`cigcrm_propose_design_delete` takes request_key, design_id and expected (the exact theme, navigation and collapsed values). Check the original request status after a lost response. Owner approval permanently removes one matching saved preset. A stale snapshot fails. Audit, claim, compare, delete and completion share a transaction. Read-back checks absence. Browser cookies remain unchanged. This does not enable deletion of business records.

### Personal record and grid layouts

Use `cigcrm_layout_catalog` with object_key (for example companies or leads) for code-defined fields and columns. It covers all 14 registry entries. The layouts only appear on pages that use the shared record or grid engine. Standalone forms, embedded tables, custom fields and other applications are outside this overlay.

Use `cigcrm_propose_layout_create` with a UUID request_key and the following example values.

```json
{
  "object_key": "companies",
  "sections": [
    {
      "title": "פרטים",
      "columns": 2,
      "fields": [
        { "key": "name", "width": 2, "label": "שם העסק" },
        { "key": "website", "width": 1 }
      ]
    }
  ],
  "columns": [
    { "key": "name", "width": 260 },
    { "key": "hp_tax_id", "width": 180 }
  ]
}
```

Use the returned record_id as layout_id with `cigcrm_get_owner_layout`. For `cigcrm_propose_layout_update` supply layout_id, a fresh request_key and the complete replacement under changes. For `cigcrm_propose_layout_delete` supply layout_id, a fresh request_key and the exact saved layout under expected. Approve separately. One layout per owner and object. Deletion restores defaults on reload. It never deletes CRM business data.

Personal sections take effect on the next record load. Unmentioned fields remain visible unless the shared layout hid them. Required fields cannot be hidden. On the full grid choose החלת הפריסה שלי to load the columns as a draft. Filters and saved views are unchanged. Widths are minimum pixel widths in the desktop table. The fixture proves the approval UI and persistence, not the full Next.js application.

### Soft deletion of one eligible lead

Call `cigcrm_preview_lead_delete` with lead_id. Use the returned snapshot without id as expected in `cigcrm_propose_lead_delete`, together with lead_id and a UUID request_key. Authorization, expiry, exact row version and eligibility are rechecked under lock. Approval hides the lead, clears next_nag_at and marks outstanding alerts handled. Read-back checks the request marker and alert fields. It never hard deletes or restores a lead.

Converted, signup, company, user, partner attribution, checkout, standing order and Google or platform outbox links block this operation. The fixture uses actual contact queue triggers but does not reproduce the entire production labels subsystem or live workers. Test only. The synthetic acceptance check resets its single archived example before each run and waits 61 seconds between request groups to respect rate limits. Allow one minute after another run.

### Restore an MCP-archived lead

Call `cigcrm_preview_lead_restore` with lead_id. Only an unlinked, eligible lead archived by the same owner's successful, separately approved MCP deletion qualifies. Pass all returned fields except id under expected to `cigcrm_propose_lead_restore`, with lead_id and a new UUID request_key. The snapshot includes the original deletion request and record revision. A separate authenticated owner approval is required. Revision checks, restore, audit linking both requests and request completion share one transaction. Failure to write the audit rolls back the restore. Replays, expiry and another owner are refused. Restoring clears only the deletion marker; it does not restart alerts, reminders, messaging or external jobs. Human read-back verifies the resulting lead and suppressed automation. This is not a general recycle bin for arbitrary historic deletions.

### Environment display name

`cigcrm_propose_environment_rename` takes environment_id, display_name and request_key. Preview includes the current company, plan, state, revision and the exact internal timelines that will receive the old and new name. Existing CRM timeline entries persist as business history separately from the minimal approval audit. The change is rejected on stale state, ambiguous cross-company email matches or more than 40 timeline destinations. The actual trigger output must equal the frozen set or the transaction rolls back. Only active, suspended and legacy_manual rows are eligible. A rename does not rename the upstream workspace, change its plan or operate billing. Synthetic acceptance covers five timeline rows via the original activity trigger.

### Permanent undo for new client and contact records

Use `cigcrm_preview_created_delete` with record_id. Pass the snapshot without id under expected in `cigcrm_propose_created_delete` with record_id and a new UUID request_key. The server requires a successful creation by this owner within the last 24 hours, matching the row creation timestamp. The record must remain untouched and unlinked. A contact must have only the original default preferences. The existing delete_contact_detach function must return zero detachments. Default contact preferences are permanently removed. The original approval history remains. Active links, labels and unfamiliar FK paths block the operation. This is not a general purge for historic records. Synthetic coverage uses minimal FK blockers and empty label tables. Recheck the complete production-equivalent schema, sync metadata, labels and logical links in isolated staging before any activation.

### Supplier drafts and Radar labels

`cigcrm_propose_supplier_create` uses request_key and values with a required name and optional profile fields. The new supplier is inactive with manual invoice collection. `cigcrm_propose_supplier_update` uses request_key, supplier_id and changes. Profile fields are description, first_name, last_name, website, address_country, address_street, address_no, address_zip and address_city. Banking, tax, activation, matching and invoice-source settings are excluded.

`cigcrm_propose_radar_x_update` and `cigcrm_propose_radar_instagram_update` use request_key, profile_id and changes containing only label. They preserve the account identity, schedule and enabled state. Read back via `cigcrm_get_owner_record`. All these tools require a separate approval. Synthetic tests cover profile edits, display labels and rejection of protected fields. No live synchronizer or external scheduler is tested.

## Private catalog drafts

With proposals enabled, use `cigcrm_propose_feature_draft_create` with a fresh request_key and values including key and name_he. Read back via `cigcrm_get_owner_record` (features). Use `cigcrm_propose_feature_draft_update` with feature_id, request_key and changes to name_he, name_en, description_he, icon, category or sort_order. Only drafts with both is_active and show_on_www false qualify. Both flags are forced false on creation and checked again on update. Key is immutable. Approval is separate. No publishing, plan links or removal.

## Optional personal grid rules

Read `cigcrm_layout_catalog` first. Use only columns marked sortable and operators listed for the field. In a complete layout replacement, optional sort accepts 1–3 unique keys in priority order. Optional filter accepts one group and one level of subgroups, AND/OR, up to 12 children per group and 20 conditions total. The existing 6500-character layout limit still applies. Example values for `cigcrm_propose_layout_create` or changes for `cigcrm_propose_layout_update`:

```json
{
  "object_key": "companies",
  "sections": [],
  "columns": [],
  "sort": [{ "key": "name", "dir": "asc" }],
  "filter": {
    "kind": "group",
    "conjunction": "or",
    "children": [
      { "kind": "cond", "field": "name", "op": "contains", "value": "דוגמה" },
      { "kind": "cond", "field": "name", "op": "is_empty" }
    ]
  }
}
```

After separate approval, choose החלת הפריסה שלי on the shared grid. Supplied grid settings replace their parts of the active draft, including the filter. Omitted settings leave that draft unchanged. A saved view is unchanged until explicitly saved. Empty sections restore the default form. Use synthetic filter values for tests. Keep secrets out of filter literals.
