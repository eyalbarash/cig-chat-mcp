import { createServer, type Server } from 'node:http';
import { once } from 'node:events';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { afterEach, describe, expect, it } from 'vitest';
import { buildCrmServer } from '../src/crm.js';

const ID = '10000000-0000-4000-8000-000000000001';
const cleanups: (() => Promise<unknown>)[] = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});
async function fixture() {
  const requests: { method: string; url: string; token: string }[] = [];
  const server: Server = createServer((req, res) => {
    const token = req.headers.authorization ?? '';
    const url = req.url ?? '';
    requests.push({ method: req.method ?? '', url, token });
    res.setHeader('content-type', 'application/json');
    if (token === 'Bearer denied') {
      res.writeHead(401).end(JSON.stringify({ secret: 'UPSTREAM-ERROR-SECRET' }));
      return;
    }
    if (token === 'Bearer not-deployed') {
      res.writeHead(404).end('{}');
      return;
    }
    if (token === 'Bearer forbidden') {
      res.writeHead(403).end('{}');
      return;
    }
    if (url.includes('q=redirect')) {
      res.writeHead(302, { location: 'http://127.0.0.1:9/forbidden' }).end();
      return;
    }
    if (url.includes('q=huge')) {
      res.end(JSON.stringify({ data: 'x'.repeat(270000) }));
      return;
    }
    const row = {
      id: ID,
      full_name: token.endsWith('account-b') ? 'Synthetic B' : 'Synthetic A',
      name: 'Synthetic company',
      title: 'Synthetic task',
      state: 'healthy',
      schedule_cron: '0 8 * * *',
      status: 'open',
      kind: 'reminder',
      text: 'Synthetic followup',
      description: 'Bearer confidential',
      api_key: 'SECRET-FIELD',
      notes: 'SECRET-NOTES',
      config: { secret: 'SECRET-CONFIG' },
      email: 'fixture@example.invalid',
    };
    if (url.includes('q=echo')) row.full_name = token.slice(7);
    const list =
      /\/(leads|contacts|clients|tasks|ops-jobs)(\?|$)/.test(url) || url.includes('/followups');
    res.end(JSON.stringify({ data: list ? Array.from({ length: 30 }, () => row) : row }));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  cleanups.push(() => new Promise<void>((resolve) => server.close(() => resolve())));
  const address = server.address() as { port: number };
  return { requests, base: 'http://127.0.0.1:' + address.port };
}
async function connect(
  base: string,
  token = 'account-a',
  scopes = 'read,leads:read,contacts:read,tasks:read,ops-jobs:read',
  flag = '--crm',
) {
  // Deliberately do not inherit production CRM or bot configuration into the child.
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: ['dist/cli.js', flag],
    env: {
      PATH: process.env.PATH ?? '',
      CIGCRM_API_TOKEN: token,
      CIGCRM_BASE_URL: base,
      CIGCRM_SCOPES: scopes,
    },
    stderr: 'pipe',
  });
  let audit = '';
  transport.stderr?.on('data', (chunk) => {
    audit += String(chunk);
  });
  const client = new Client({ name: 'crm-fixture-test', version: '1' });
  await client.connect(transport);
  cleanups.push(() => client.close());
  return { client, audit: () => audit };
}
const call = (client: Client, name: string, args: Record<string, unknown> = {}) =>
  client.callTool({ name: 'cigcrm_' + name, arguments: args });

describe('built CLI --crm over real MCP stdio (synthetic loopback only)', () => {
  it('initializes and exposes only the 11 typed read tools; all endpoint families work', async () => {
    const f = await fixture(),
      { client } = await connect(f.base);
    const tools = (await client.listTools()).tools;
    expect(tools).toHaveLength(11);
    for (const t of tools) {
      expect(t.name).toMatch(/^cigcrm_/);
      expect(t.annotations?.readOnlyHint).toBe(true);
      expect(t.inputSchema.type).toBe('object');
    }
    for (const [name, args] of [
      ['search_leads', { q: 'Synthetic', limit: 2 }],
      ['get_lead', { id: ID }],
      ['search_contacts', { email: 'fixture@example.invalid' }],
      ['get_contact', { id: ID }],
      ['search_clients', { status: 'active' }],
      ['get_client', { id: ID }],
      ['search_tasks', { done: false }],
      ['get_task', { id: 7 }],
      ['list_followups', { lead_id: ID, status: 'open' }],
      ['operational_status', { enabled: true }],
      ['get_operational_job', { id: 'fixture-job' }],
    ] as const) {
      const result = await call(client, name, args);
      expect(result.isError).toBe(false);
      expect(JSON.stringify(result)).not.toMatch(/SECRET-|confidential/);
      if (name.includes('operational')) {
        expect(JSON.stringify(result)).toContain('healthy');
        expect(JSON.stringify(result)).toContain('0 8 * * *');
      }
    }
    const limited = await call(client, 'search_leads', { q: 'Synthetic', limit: 2 });
    expect(JSON.parse((limited.content as { text: string }[])[0]!.text).data).toHaveLength(2);
    expect(f.requests.every((r) => r.method === 'GET')).toBe(true);
    expect(f.requests.some((r) => r.url.includes('done=false'))).toBe(true);
  });
  it('company profile advertises only two tools, uses only company routes and never falls back on 404', async () => {
    const f = await fixture();
    const c = await connect(f.base, 'account-a', 'mcp-company:read', '--crm-company');
    expect(c.client.getServerVersion()?.name).toBe('cigchat-crm-company');
    expect((await c.client.listTools()).tools.map((t) => t.name)).toEqual([
      'cigcrm_search_leads',
      'cigcrm_get_lead',
    ]);
    expect((await call(c.client, 'search_leads', { q: 'Synthetic' })).isError).toBe(false);
    expect((await call(c.client, 'get_lead', { id: ID })).isError).toBe(false);
    expect(f.requests.every((r) => r.url.startsWith('/api/ext/mcp-company/leads'))).toBe(true);
    expect((await call(c.client, 'get_task', { id: 1 })).isError).toBe(true);
    const denied = await connect(f.base, 'not-deployed', 'mcp-company:read', '--crm-company');
    expect((await call(denied.client, 'get_lead', { id: ID })).isError).toBe(true);
    expect(f.requests.every((r) => r.url.startsWith('/api/ext/mcp-company/'))).toBe(true);
  });
  it('local scopes default to no tools and never grant API authority', async () => {
    const f = await fixture();
    const empty = await connect(f.base, 'account-a', '');
    expect(empty.client.getServerCapabilities()?.tools).toBeUndefined();
    await expect(empty.client.listTools()).rejects.toThrow('Method not found');
    const scoped = await connect(f.base, 'forbidden', 'tasks:read');
    expect((await scoped.client.listTools()).tools.map((t) => t.name)).toEqual([
      'cigcrm_search_tasks',
      'cigcrm_get_task',
    ]);
    expect((await call(scoped.client, 'get_task', { id: 1 })).isError).toBe(true);
  });
  it('denies invalid credentials without echoing upstream bodies or credentials', async () => {
    const f = await fixture();
    const c = await connect(f.base, 'denied');
    const result = await call(c.client, 'search_leads', { q: 'Synthetic' });
    expect(result.isError).toBe(true);
    expect(JSON.stringify(result)).toContain('crm_http_401');
    expect(JSON.stringify(result)).not.toContain('UPSTREAM-ERROR-SECRET');
    expect(c.audit()).not.toContain('Bearer');
  });
  it('keeps credentials and responses separate across two simultaneous processes', async () => {
    const f = await fixture();
    const a = await connect(f.base),
      b = await connect(f.base, 'account-b');
    const [ra, rb] = await Promise.all([
      call(a.client, 'get_lead', { id: ID }),
      call(b.client, 'get_lead', { id: ID }),
    ]);
    expect(JSON.stringify(ra)).toContain('Synthetic A');
    expect(JSON.stringify(ra)).not.toContain('Synthetic B');
    expect(JSON.stringify(rb)).toContain('Synthetic B');
    expect(JSON.stringify(rb)).not.toContain('Synthetic A');
    expect(new Set(f.requests.map((r) => r.token)).size).toBe(2);
  });
  it('rejects invalid IDs, limits and all writes without issuing requests', async () => {
    const f = await fixture(),
      { client } = await connect(f.base);
    for (const [name, args] of [
      ['get_lead', { id: '../agent' }],
      ['get_lead', { id: ID, base_url: 'https://example.invalid', confirm: true }],
      ['search_leads', { q: 'ok', limit: 100 }],
      ['get_task', { id: -1 }],
      ['update_task', { id: 1, done: true, confirm: true }],
      ['log_activity', { confirm: true }],
    ] as const) {
      expect((await call(client, name, args)).isError).toBe(true);
    }
    expect(f.requests).toHaveLength(0);
  });
  it('bounds responses, blocks redirects, redacts echoed token and rate limits calls', async () => {
    const f = await fixture(),
      c = await connect(f.base);
    for (const q of ['redirect', 'huge'])
      expect((await call(c.client, 'search_leads', { q })).isError).toBe(true);
    expect(JSON.stringify(await call(c.client, 'search_leads', { q: 'echo' }))).not.toContain(
      'account-a',
    );
    for (let i = 0; i < 27; i++) await call(c.client, 'get_task', { id: 1 });
    const limited = await call(c.client, 'get_task', { id: 1 });
    expect(JSON.stringify(limited)).toContain('rate_limited');
    expect(f.requests).toHaveLength(30);
    expect(c.audit()).not.toMatch(/account-a|SECRET|Synthetic|example.invalid/);
  });
});
describe('CRM startup fails closed', () => {
  it('requires credentials, rejects arbitrary hosts, userinfo, paths and write scopes', () => {
    expect(() => buildCrmServer({})).toThrow('CIGCRM_API_TOKEN');
    for (const base of [
      'https://example.invalid',
      'http://crm.cig.chat',
      'https://crm.cig.chat/evil',
      'https://user@crm.cig.chat',
      'https://crm.cig.chat/?token=secret',
    ])
      expect(() => buildCrmServer({ CIGCRM_API_TOKEN: 'fixture', CIGCRM_BASE_URL: base })).toThrow(
        'CRM origin',
      );
    expect(() =>
      buildCrmServer({ CIGCRM_API_TOKEN: 'fixture', CIGCRM_SCOPES: 'tasks:write' }),
    ).toThrow('Writes are unsupported');
  });
});
