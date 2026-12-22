import { createServer } from 'node:http';
import { once } from 'node:events';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { afterEach, describe, it, expect } from 'vitest';
import { buildOwnerServer } from '../src/owner.js';
const close: (() => Promise<unknown>)[] = [];
afterEach(async () => {
  for (const fn of close.splice(0).reverse()) await fn();
});
async function connect(enabled = false, flag = '--crm-owner') {
  const requests: { method: string; path: string; body: unknown }[] = [];
  const server = createServer(async (req, res) => {
    let text = '';
    for await (const chunk of req) text += String(chunk);
    requests.push({
      method: req.method ?? '',
      path: req.url ?? '',
      body: text ? JSON.parse(text) : null,
    });
    res.setHeader('content-type', 'application/json');
    res.end(
      JSON.stringify({
        request_id: '30000000-0000-4000-8000-000000000003',
        state: 'pending',
        approval_path: '/mcp-owner/approvals/30000000-0000-4000-8000-000000000003',
      }),
    );
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  close.push(() => new Promise<void>((r) => server.close(() => r())));
  const port = (server.address() as { port: number }).port;
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: ['dist/cli.js', flag],
    env: {
      PATH: process.env.PATH ?? '',
      CIGCRM_API_TOKEN: 'fixture-owner',
      CIGCRM_BASE_URL: 'http://127.0.0.1:' + port,
      CIGCRM_SCOPES:
        flag === '--crm-company' ? 'mcp-company:read' : 'mcp-owner:read,mcp-owner:propose',
      ...(enabled ? { CIGCRM_WRITES_ENABLED: 'true' } : {}),
    },
    stderr: 'pipe',
  });
  transport.stderr?.on('data', () => {});
  const client = new Client({ name: 'owner-fixture', version: '1' });
  await client.connect(transport);
  close.push(() => client.close());
  return { client, requests };
}
describe('owner profile through built CLI stdio', () => {
  it('reads history only for UUIDs', async () => {
    const c = await connect();
    const call = (record_id: string) =>
      c.client.callTool({ name: 'cigcrm_owner_record_history', arguments: { record_id } });
    expect((await call('../private')).isError).toBe(true);
    const id = '30000000-0000-4000-8000-000000000003';
    expect((await call(id)).isError).toBe(false);
    expect(c.requests).toEqual([
      { method: 'GET', path: '/api/ext/mcp-owner/records/history/' + id, body: null },
    ]);
  });
  it('exposes bounded catalog/query reads without enabling writes', async () => {
    const c = await connect();
    expect(
      (await c.client.callTool({ name: 'cigcrm_owner_query_catalog', arguments: {} })).isError,
    ).toBe(false);
    expect(
      (
        await c.client.callTool({
          name: 'cigcrm_query_owner_records',
          arguments: { resource: 'clients', q: 'Synthetic', limit: 2 },
        })
      ).isError,
    ).toBe(false);
    expect(c.requests).toEqual([
      { method: 'GET', path: '/api/ext/mcp-owner/query', body: null },
      {
        method: 'POST',
        path: '/api/ext/mcp-owner/query',
        body: { resource: 'clients', q: 'Synthetic', limit: 2, page: 1 },
      },
    ]);
    for (const args of [
      { resource: 'secrets' },
      { resource: 'clients', limit: 26 },
      { resource: 'clients', sql: 'select *' },
      { resource: 'clients', page: 401 },
    ])
      expect(
        (await c.client.callTool({ name: 'cigcrm_query_owner_records', arguments: args })).isError,
      ).toBe(true);
    expect(c.requests).toHaveLength(2);
  });
  it('does not expose proposals by default', async () => {
    const c = await connect();
    expect((await c.client.listTools()).tools.map((t) => t.name)).toEqual([
      'cigcrm_owner_query_catalog',
      'cigcrm_query_owner_records',
      'cigcrm_owner_record_history',
      'cigcrm_preview_lead_restore',
      'cigcrm_preview_created_delete',
      'cigcrm_preview_lead_delete',
      'cigcrm_layout_catalog',
      'cigcrm_get_owner_layout',
      'cigcrm_get_owner_record',
      'cigcrm_client_update_status',
      'cigcrm_get_owner_client',
      'cigcrm_get_owner_contact',
      'cigcrm_get_owner_lead',
      'cigcrm_get_owner_design',
    ]);
  });
  it('only exposes propose/status after explicit opt-in; no tool can approve or execute', async () => {
    const c = await connect(true);
    const names = (await c.client.listTools()).tools.map((t) => t.name);
    expect(names).toEqual([
      'cigcrm_owner_query_catalog',
      'cigcrm_query_owner_records',
      'cigcrm_owner_record_history',
      'cigcrm_preview_lead_restore',
      'cigcrm_preview_created_delete',
      'cigcrm_preview_lead_delete',
      'cigcrm_layout_catalog',
      'cigcrm_get_owner_layout',
      'cigcrm_get_owner_record',
      'cigcrm_client_update_status',
      'cigcrm_get_owner_client',
      'cigcrm_get_owner_contact',
      'cigcrm_get_owner_lead',
      'cigcrm_get_owner_design',
      'cigcrm_propose_created_delete',
      'cigcrm_propose_environment_rename',
      'cigcrm_propose_lead_delete',
      'cigcrm_propose_lead_restore',
      'cigcrm_propose_layout_create',
      'cigcrm_propose_layout_update',
      'cigcrm_propose_layout_delete',
      'cigcrm_propose_design_delete',
      'cigcrm_propose_client_update',
      'cigcrm_propose_contact_update',
      'cigcrm_propose_lead_update',
      'cigcrm_propose_design_update',
      'cigcrm_propose_feature_draft_update',
      'cigcrm_propose_supplier_update',
      'cigcrm_propose_radar_x_update',
      'cigcrm_propose_radar_instagram_update',
      'cigcrm_propose_client_create',
      'cigcrm_propose_contact_create',
      'cigcrm_propose_design_create',
      'cigcrm_propose_feature_draft_create',
      'cigcrm_propose_supplier_create',
    ]);
    const args = {
      request_key: '10000000-0000-4000-8000-000000000001',
      client_id: '20000000-0000-4000-8000-000000000002',
      changes: { hp_tax_id: 'Synthetic tax update' },
    };
    expect(
      (await c.client.callTool({ name: 'cigcrm_propose_client_update', arguments: args })).isError,
    ).toBe(false);
    expect(c.requests).toEqual([
      {
        method: 'POST',
        path: '/api/ext/mcp-owner/records/clients/changes',
        body: {
          request_key: args.request_key,
          operation: 'update',
          record_id: args.client_id,
          changes: args.changes,
        },
      },
    ]);
    expect(
      (
        await c.client.callTool({
          name: 'cigcrm_propose_client_update',
          arguments: { ...args, approved: true },
        })
      ).isError,
    ).toBe(true);
    for (const name of ['cigcrm_approve', 'cigcrm_execute', 'cigcrm_delete_client'])
      expect((await c.client.callTool({ name, arguments: {} })).isError).toBe(true);
    expect(c.requests).toHaveLength(1);
  });
  it('rejects external effects and technical fields before HTTP dispatch', async () => {
    const c = await connect(true),
      key = '10000000-0000-4000-8000-000000000001';
    for (const [name, args] of [
      [
        'cigcrm_propose_client_update',
        { request_key: key, client_id: key, changes: { name: 'external sync' } },
      ],
      [
        'cigcrm_propose_contact_update',
        { request_key: key, contact_id: key, changes: { is_primary: true } },
      ],
      [
        'cigcrm_propose_supplier_update',
        { request_key: key, supplier_id: key, changes: { bank: 'forbidden' } },
      ],
      [
        'cigcrm_propose_radar_x_update',
        { request_key: key, profile_id: key, changes: { enabled: true } },
      ],
      [
        'cigcrm_propose_radar_instagram_update',
        { request_key: key, profile_id: key, changes: { username: 'blocked' } },
      ],
      [
        'cigcrm_propose_design_update',
        {
          request_key: key,
          design_id: key,
          changes: { theme: 'dark', navigation: 'vertical', collapsed: true, css: 'forbidden' },
        },
      ],
      ['cigcrm_get_owner_record', { object: 'audit_logs', record_id: key }],
      [
        'cigcrm_propose_lead_update',
        { request_key: key, lead_id: key, changes: { stage: 'converted' } },
      ],
      ['cigcrm_propose_lead_create', { request_key: key, values: { full_name: 'not exposed' } }],
    ] as const)
      expect((await c.client.callTool({ name, arguments: args })).isError).toBe(true);
    expect(c.requests).toHaveLength(0);
  });
  it('company profile remains isolated even if the owner opt-in flag is present', async () => {
    const c = await connect(true, '--crm-company');
    expect((await c.client.listTools()).tools.map((t) => t.name)).toEqual([
      'cigcrm_search_leads',
      'cigcrm_get_lead',
    ]);
    expect(
      (await c.client.callTool({ name: 'cigcrm_propose_client_update', arguments: {} })).isError,
    ).toBe(true);
    expect(c.requests).toHaveLength(0);
  });
  it('rejects legacy/global scopes and arbitrary origins', () => {
    expect(() =>
      buildOwnerServer({ CIGCRM_API_TOKEN: 'fixture', CIGCRM_SCOPES: 'read,write' }),
    ).toThrow('dedicated owner');
    expect(() =>
      buildOwnerServer({ CIGCRM_API_TOKEN: 'fixture', CIGCRM_BASE_URL: 'https://example.invalid' }),
    ).toThrow('origin');
  });
});
