// Idempotency proof: run this twice — counts must be identical both times.
import * as db from '../src/db.js';

const seeded = db.seedIfEmpty();
console.log(seeded ? 'seeded fresh database' : 'database already seeded — skipped');
console.log('counts:', JSON.stringify(db.counts()));
console.log('sample clients:');
for (const c of db.listClients().slice(0, 3)) {
  console.log(` #${c.id} ${c.name} [${c.status}] — ${c.business_type}, ${c.city}`);
}
