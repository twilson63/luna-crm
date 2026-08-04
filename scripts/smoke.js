// End-to-end smoke test. Boots the real server on an ephemeral port with a
// throwaway database, walks the full student journey over Streamable HTTP,
// and tears everything down. Exits 0 on success, 1 on any failed assertion.
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';

// PORT=0 lets the OS pick a free port; we read the assigned one from the
// server's startup line, so the smoke test can never collide with (or worse,
// assert against) another locally running instance.
const server = spawn('node', ['src/server.js'], {
  env: {
    ...process.env,
    PORT: '0',
    DATABASE_PATH: join(mkdtempSync(join(tmpdir(), 'luna-crm-smoke-')), 'smoke.db'),
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});
server.stderr.on('data', (chunk) => {
  const text = chunk.toString();
  if (!/ExperimentalWarning|trace-warnings/.test(text)) process.stderr.write(text);
});

let BASE;

async function waitForReady() {
  let stdout = '';
  const port = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`server did not announce a port. Output:\n${stdout}`)), 5000);
    server.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
      const match = stdout.match(/listening on http:\/\/0\.0\.0\.0:(\d+)\/mcp/);
      if (match) {
        clearTimeout(timer);
        resolve(Number(match[1]));
      }
    });
    server.on('exit', (code) => reject(new Error(`server exited early (code ${code}). Output:\n${stdout}`)));
  });
  BASE = `http://localhost:${port}`;
  for (let i = 0; i < 50; i++) {
    try {
      const res = await fetch(`${BASE}/`);
      if (res.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('server announced a port but never answered');
}

let nextId = 1;
async function rpc(method, params = {}) {
  const res = await fetch(`${BASE}/mcp`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: nextId++, method, params }),
  });
  const body = await res.json();
  if (body.error) throw new Error(`${method} → JSON-RPC error: ${body.error.message}`);
  return body.result;
}

const toolJson = (result) =>
  JSON.parse(result.content[0].text.split('\n\n').slice(1).join('\n\n'));

try {
  await waitForReady();

  const init = await rpc('initialize', {
    protocolVersion: '2025-03-26',
    capabilities: {},
    clientInfo: { name: 'smoke', version: '1.0.0' },
  });
  assert.equal(init.serverInfo.name, 'luna-noodles-crm');
  console.log('✓ initialize');

  const { tools } = await rpc('tools/list');
  const names = tools.map((t) => t.name).sort();
  assert.deepEqual(names, [
    'convert_opportunity_to_customer',
    'create_client',
    'create_contact',
    'create_opportunity',
    'list_clients',
    'list_contacts',
    'list_opportunities',
  ]);
  console.log(`✓ tools/list — ${tools.length} tools`);

  const call = async (name, args = {}) => {
    const result = await rpc('tools/call', { name, arguments: args });
    assert.ok(!result.isError, `${name} unexpectedly errored: ${result.content?.[0]?.text}`);
    return result;
  };

  const clients = toolJson(await call('list_clients'));
  assert.ok(clients.length >= 8);
  console.log(`✓ list_clients — ${clients.length} seeded clients`);

  const newClient = toolJson(
    await call('create_client', {
      name: 'Smoke Test Oyster Bar',
      business_type: 'restaurant partner',
      city: 'Charleston, SC',
    })
  );
  assert.equal(newClient.status, 'prospect');
  console.log(`✓ create_client — #${newClient.id} starts as prospect`);

  const contact = toolJson(
    await call('create_contact', { client_id: newClient.id, name: 'Smokey Tester', role: 'GM' })
  );
  assert.equal(contact.client_id, newClient.id);
  console.log(`✓ create_contact — #${contact.id} linked to client #${newClient.id}`);

  const opp = toolJson(
    await call('create_opportunity', {
      client_id: newClient.id,
      title: 'Late-night noodle window',
      value_usd: 5000,
    })
  );
  assert.equal(opp.status, 'open');
  console.log(`✓ create_opportunity — #${opp.id} is open`);

  const converted = toolJson(
    await call('convert_opportunity_to_customer', { opportunity_id: opp.id })
  );
  assert.equal(converted.opportunity.status, 'won');
  assert.equal(converted.client.status, 'customer');
  console.log(`✓ convert — opportunity #${opp.id} open→won, client #${newClient.id} prospect→customer`);

  const opps = toolJson(await call('list_opportunities'));
  const mine = opps.find((o) => o.id === opp.id);
  assert.equal(mine.status, 'won');
  assert.equal(mine.client_status, 'customer');
  console.log('✓ list_opportunities — conversion visible in listing');

  const bad = await rpc('tools/call', {
    name: 'convert_opportunity_to_customer',
    arguments: { opportunity_id: opp.id },
  });
  assert.equal(bad.isError, true);
  console.log('✓ double-convert rejected with tool error');

  console.log('\nSMOKE PASSED');
} catch (err) {
  console.error('\nSMOKE FAILED:', err.message);
  process.exitCode = 1;
} finally {
  server.kill();
}
