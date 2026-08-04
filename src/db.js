// Single-module database layer. All SQL lives here, behind prepared
// statements, so swapping node:sqlite for better-sqlite3 is a one-file
// change. node:sqlite is flag-free from Node 22.13 (still emits an
// ExperimentalWarning — harmless).
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import * as seed from './seed-data.js';

const DATABASE_PATH = process.env.DATABASE_PATH ?? './data/crm.db';

// Demo guardrails: an anonymous public server must not let one visitor fill
// the disk or dump unbounded lists at every other visitor.
export const MAX_ROWS_PER_TABLE = 5000;
export const LIST_LIMIT = 200;

const CLIENT_STATUSES = ['prospect', 'customer'];
const OPPORTUNITY_STATUSES = ['open', 'won', 'lost'];

mkdirSync(dirname(DATABASE_PATH), { recursive: true });
const db = new DatabaseSync(DATABASE_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS clients (
    id            INTEGER PRIMARY KEY,
    name          TEXT NOT NULL,
    status        TEXT NOT NULL DEFAULT 'prospect'
                    CHECK (status IN ('prospect', 'customer')),
    business_type TEXT,
    city          TEXT,
    notes         TEXT,
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS contacts (
    id         INTEGER PRIMARY KEY,
    client_id  INTEGER NOT NULL REFERENCES clients(id),
    name       TEXT NOT NULL,
    role       TEXT,
    email      TEXT,
    phone      TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS opportunities (
    id                  INTEGER PRIMARY KEY,
    client_id           INTEGER NOT NULL REFERENCES clients(id),
    title               TEXT NOT NULL,
    description         TEXT,
    value_usd           REAL,
    status              TEXT NOT NULL DEFAULT 'open'
                          CHECK (status IN ('open', 'won', 'lost')),
    expected_close_date TEXT,
    created_at          TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

function assertRoomFor(table) {
  const { n } = db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get();
  if (n >= MAX_ROWS_PER_TABLE) {
    throw new Error(
      `The ${table} table is at its demo cap of ${MAX_ROWS_PER_TABLE} rows. ` +
        'This is a shared classroom database — ask the instructor to reset it.'
    );
  }
}

function getClient(id) {
  return db.prepare('SELECT * FROM clients WHERE id = ?').get(id);
}

function getOpportunity(id) {
  return db.prepare('SELECT * FROM opportunities WHERE id = ?').get(id);
}

export function listClients() {
  return db
    .prepare('SELECT * FROM clients ORDER BY id LIMIT ?')
    .all(LIST_LIMIT);
}

export function listContacts() {
  return db
    .prepare(
      `SELECT contacts.*, clients.name AS client_name
       FROM contacts JOIN clients ON clients.id = contacts.client_id
       ORDER BY contacts.id LIMIT ?`
    )
    .all(LIST_LIMIT);
}

export function listOpportunities() {
  return db
    .prepare(
      `SELECT opportunities.*, clients.name AS client_name, clients.status AS client_status
       FROM opportunities JOIN clients ON clients.id = opportunities.client_id
       ORDER BY opportunities.id LIMIT ?`
    )
    .all(LIST_LIMIT);
}

export function createClient({ name, status = 'prospect', business_type, city, notes }) {
  if (!CLIENT_STATUSES.includes(status)) {
    throw new Error(`status must be one of: ${CLIENT_STATUSES.join(', ')}`);
  }
  assertRoomFor('clients');
  const { lastInsertRowid } = db
    .prepare('INSERT INTO clients (name, status, business_type, city, notes) VALUES (?, ?, ?, ?, ?)')
    .run(name, status, business_type ?? null, city ?? null, notes ?? null);
  return getClient(lastInsertRowid);
}

export function createContact({ client_id, name, role, email, phone }) {
  if (!getClient(client_id)) {
    throw new Error(`No client with id ${client_id}. Use list_clients to see valid ids.`);
  }
  assertRoomFor('contacts');
  const { lastInsertRowid } = db
    .prepare('INSERT INTO contacts (client_id, name, role, email, phone) VALUES (?, ?, ?, ?, ?)')
    .run(client_id, name, role ?? null, email ?? null, phone ?? null);
  return db
    .prepare(
      `SELECT contacts.*, clients.name AS client_name
       FROM contacts JOIN clients ON clients.id = contacts.client_id
       WHERE contacts.id = ?`
    )
    .get(lastInsertRowid);
}

export function createOpportunity({ client_id, title, description, value_usd, expected_close_date }) {
  if (!getClient(client_id)) {
    throw new Error(`No client with id ${client_id}. Use list_clients to see valid ids.`);
  }
  assertRoomFor('opportunities');
  const { lastInsertRowid } = db
    .prepare(
      `INSERT INTO opportunities (client_id, title, description, value_usd, expected_close_date)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(client_id, title, description ?? null, value_usd ?? null, expected_close_date ?? null);
  return getOpportunity(lastInsertRowid);
}

// Winning an opportunity promotes its client to a customer. Both writes
// happen in one transaction so a crash can't leave a won opportunity on a
// prospect.
export function convertOpportunity(opportunity_id) {
  const opp = getOpportunity(opportunity_id);
  if (!opp) {
    throw new Error(`No opportunity with id ${opportunity_id}. Use list_opportunities to see valid ids.`);
  }
  if (opp.status !== 'open') {
    throw new Error(
      `Opportunity ${opportunity_id} ("${opp.title}") is already ${opp.status} — only open opportunities can be converted.`
    );
  }
  db.exec('BEGIN');
  try {
    db.prepare("UPDATE opportunities SET status = 'won' WHERE id = ?").run(opportunity_id);
    db.prepare("UPDATE clients SET status = 'customer' WHERE id = ?").run(opp.client_id);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  return { opportunity: getOpportunity(opportunity_id), client: getClient(opp.client_id) };
}

export function counts() {
  const count = (table) => db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n;
  return { clients: count('clients'), contacts: count('contacts'), opportunities: count('opportunities') };
}

// Seed only when the database is brand new, so restarts never duplicate
// data and "delete the DB file + restart" is the whole reset procedure.
export function seedIfEmpty() {
  if (counts().clients > 0) return false;
  db.exec('BEGIN');
  try {
    const clientIds = {};
    const insertClient = db.prepare(
      'INSERT INTO clients (name, status, business_type, city, notes) VALUES (?, ?, ?, ?, ?)'
    );
    for (const c of seed.clients) {
      const { lastInsertRowid } = insertClient.run(c.name, c.status, c.business_type, c.city, c.notes);
      clientIds[c.key] = lastInsertRowid;
    }
    const insertContact = db.prepare(
      'INSERT INTO contacts (client_id, name, role, email, phone) VALUES (?, ?, ?, ?, ?)'
    );
    for (const c of seed.contacts) {
      insertContact.run(clientIds[c.client], c.name, c.role, c.email, c.phone);
    }
    const insertOpp = db.prepare(
      `INSERT INTO opportunities (client_id, title, description, value_usd, status, expected_close_date)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    for (const o of seed.opportunities) {
      insertOpp.run(clientIds[o.client], o.title, o.description, o.value_usd, o.status, o.expected_close_date);
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  return true;
}
