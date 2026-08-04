import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Isolate the test database — db.js reads DATABASE_PATH at import time, so
// the env var must be set before the module loads.
process.env.DATABASE_PATH = join(mkdtempSync(join(tmpdir(), 'luna-crm-test-')), 'test.db');
const db = await import('../src/db.js');

before(() => {
  db.seedIfEmpty();
});

test('seeding is idempotent', () => {
  const first = db.counts();
  assert.equal(db.seedIfEmpty(), false, 'second seed call must be a no-op');
  assert.deepEqual(db.counts(), first);
  assert.ok(first.clients >= 8 && first.contacts >= 12 && first.opportunities >= 10);
});

test('seed spans both client statuses and all opportunity statuses', () => {
  const clientStatuses = new Set(db.listClients().map((c) => c.status));
  assert.deepEqual([...clientStatuses].sort(), ['customer', 'prospect']);
  const oppStatuses = new Set(db.listOpportunities().map((o) => o.status));
  assert.deepEqual([...oppStatuses].sort(), ['lost', 'open', 'won']);
});

test('convert marks the opportunity won and promotes the client to customer', () => {
  const client = db.createClient({ name: 'Test Prospect LLC' });
  assert.equal(client.status, 'prospect');
  const opp = db.createOpportunity({ client_id: client.id, title: 'Test deal', value_usd: 100 });
  assert.equal(opp.status, 'open');

  const result = db.convertOpportunity(opp.id);
  assert.equal(result.opportunity.status, 'won');
  assert.equal(result.client.status, 'customer');
  assert.equal(result.client.id, client.id);
});

test('converting a non-open opportunity is rejected with a clear message', () => {
  const client = db.createClient({ name: 'Already Won Inc' });
  const opp = db.createOpportunity({ client_id: client.id, title: 'Done deal' });
  db.convertOpportunity(opp.id);
  assert.throws(() => db.convertOpportunity(opp.id), /already won/);
});

test('converting a nonexistent opportunity is rejected', () => {
  assert.throws(() => db.convertOpportunity(999999), /No opportunity with id 999999/);
});

test('creating a contact or opportunity for a nonexistent client is rejected', () => {
  assert.throws(() => db.createContact({ client_id: 999999, name: 'Nobody' }), /No client with id/);
  assert.throws(() => db.createOpportunity({ client_id: 999999, title: 'Nothing' }), /No client with id/);
});

test('row cap returns a friendly error instead of inserting', () => {
  const start = db.counts().contacts;
  const clientId = db.listClients()[0].id;
  for (let i = start; i < db.MAX_ROWS_PER_TABLE; i++) {
    db.createContact({ client_id: clientId, name: `Filler ${i}` });
  }
  assert.throws(
    () => db.createContact({ client_id: clientId, name: 'One Too Many' }),
    /demo cap/
  );
  assert.equal(db.counts().contacts, db.MAX_ROWS_PER_TABLE);
});

test('list results are capped', () => {
  assert.ok(db.listContacts().length <= db.LIST_LIMIT);
});
