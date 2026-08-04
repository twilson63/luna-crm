// MCP tool surface. createServer() returns a fresh McpServer per request
// (stateless Streamable HTTP), so nothing here may hold per-connection state.
//
// inputSchema takes a ZodRawShape (plain object of Zod types) — wrapping it
// in z.object() breaks the JSON Schema the SDK emits for tools/list.
// Tools declare no outputSchema; results are one text block of pretty-printed
// JSON, since the SDK forbids structuredContent without an outputSchema.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import * as db from './db.js';

const SHORT = 200; // names, titles, roles, cities, emails, phones
const LONG = 2000; // notes, descriptions
const MAX_VALUE_USD = 10_000_000;

function ok(summary, data) {
  return {
    content: [{ type: 'text', text: `${summary}\n\n${JSON.stringify(data, null, 2)}` }],
  };
}

function toolError(err) {
  return {
    content: [{ type: 'text', text: `Error: ${err.message}` }],
    isError: true,
  };
}

const run = (fn) => async (args) => {
  try {
    return fn(args);
  } catch (err) {
    return toolError(err);
  }
};

// Lists are capped at LIST_LIMIT with no pagination; when the table has
// grown past the cap, say so instead of letting the LLM report 200 as the
// total.
function listSummary(rows, total, noun) {
  return total > rows.length
    ? `Showing first ${rows.length} of ${total} ${noun} (no pagination).`
    : `${rows.length} ${noun}.`;
}

export function createServer() {
  const server = new McpServer({ name: 'luna-noodles-crm', version: '1.0.0' });

  server.registerTool(
    'list_clients',
    {
      title: 'List clients',
      description:
        'List the businesses in the Luna Noodles CRM (first 200, no pagination). Each client is a B2B account — a brewery hosting the truck, a corporate lunch account, an event venue — with a status of "prospect" (not yet buying) or "customer" (has bought). Use this first to find client ids for the other tools.',
      inputSchema: {},
    },
    run(() => {
      const rows = db.listClients();
      return ok(listSummary(rows, db.counts().clients, 'clients'), rows);
    })
  );

  server.registerTool(
    'list_contacts',
    {
      title: 'List contacts',
      description:
        'List the people in the CRM (first 200, no pagination) — the humans who work at client businesses, e.g. a taproom manager or event coordinator. Each contact includes its client_id and client_name so you can see who belongs to which account.',
      inputSchema: {},
    },
    run(() => {
      const rows = db.listContacts();
      return ok(listSummary(rows, db.counts().contacts, 'contacts'), rows);
    })
  );

  server.registerTool(
    'list_opportunities',
    {
      title: 'List opportunities',
      description:
        'List potential and past deals (first 200, no pagination) — catering gigs, residencies, lunch contracts. Each has a status: "open" (still in play), "won" (booked), or "lost". Includes the client\'s name and current status. Use this to find open opportunities worth converting.',
      inputSchema: {},
    },
    run(() => {
      const rows = db.listOpportunities();
      return ok(listSummary(rows, db.counts().opportunities, 'opportunities'), rows);
    })
  );

  server.registerTool(
    'create_client',
    {
      title: 'Create a client',
      description:
        'Add a new business account to the CRM. Defaults to status "prospect" — clients become "customer" when an opportunity is converted (or you can set status directly). This is a public classroom demo: use fictional businesses only.',
      inputSchema: {
        name: z.string().min(1).max(SHORT).describe('Business name, e.g. "Wando River Brewing"'),
        status: z.enum(['prospect', 'customer']).optional().describe('Defaults to "prospect"'),
        business_type: z.string().max(SHORT).optional().describe('e.g. "brewery", "wedding planner", "corporate lunch account"'),
        city: z.string().max(SHORT).optional().describe('e.g. "Charleston, SC"'),
        notes: z.string().max(LONG).optional().describe('Free-form notes about the account'),
      },
    },
    run((args) => {
      const row = db.createClient(args);
      return ok(`Created client #${row.id}: ${row.name} [${row.status}].`, row);
    })
  );

  server.registerTool(
    'create_contact',
    {
      title: 'Create a contact',
      description:
        'Add a person to an existing client account. Requires a valid client_id — call list_clients first if you don\'t have one. Fictional people only; never enter real personal data.',
      inputSchema: {
        client_id: z.number().int().positive().describe('Id of the client this person works for'),
        name: z.string().min(1).max(SHORT).describe('Full name'),
        role: z.string().max(SHORT).optional().describe('Job title, e.g. "Events Coordinator"'),
        email: z.string().max(SHORT).optional().describe('Email address (fictional)'),
        phone: z.string().max(SHORT).optional().describe('Phone number (fictional)'),
      },
    },
    run((args) => {
      const row = db.createContact(args);
      return ok(`Created contact #${row.id} at ${row.client_name}.`, row);
    })
  );

  server.registerTool(
    'create_opportunity',
    {
      title: 'Create an opportunity',
      description:
        'Add a potential deal for an existing client — a catering request, a residency, a lunch contract. Starts with status "open". Requires a valid client_id (see list_clients). When the deal is booked, use convert_opportunity_to_customer.',
      inputSchema: {
        client_id: z.number().int().positive().describe('Id of the client this deal is with'),
        title: z.string().min(1).max(SHORT).describe('Short deal name, e.g. "Oyster roast noodle bar"'),
        description: z.string().max(LONG).optional().describe('What the deal involves'),
        value_usd: z.number().min(0).max(MAX_VALUE_USD).optional().describe('Estimated value in US dollars'),
        expected_close_date: z.string().max(SHORT).optional().describe('ISO date, e.g. "2026-09-15"'),
      },
    },
    run((args) => {
      const row = db.createOpportunity(args);
      return ok(`Created opportunity #${row.id}: "${row.title}".`, row);
    })
  );

  server.registerTool(
    'convert_opportunity_to_customer',
    {
      title: 'Convert an opportunity to a customer',
      description:
        'Mark an open opportunity as won AND promote its client to "customer" status, in one transaction. This is how a prospect becomes a customer in this CRM. Fails with a clear message if the opportunity is already won or lost. Returns both updated records.',
      inputSchema: {
        opportunity_id: z.number().int().positive().describe('Id of the open opportunity to convert (see list_opportunities)'),
      },
    },
    run(({ opportunity_id }) => {
      const { opportunity, client } = db.convertOpportunity(opportunity_id);
      return ok(
        `Opportunity #${opportunity.id} ("${opportunity.title}") is now won; ${client.name} is now a customer.`,
        { opportunity, client }
      );
    })
  );

  return server;
}
