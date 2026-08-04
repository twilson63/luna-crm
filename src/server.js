// Stateless Streamable HTTP endpoint for the Luna Noodles demo CRM.
// Every POST gets a fresh McpServer + transport, so there are no sessions
// to store and a Render restart loses nothing. This server is deliberately
// public and unauthenticated (classroom demo) — DNS-rebinding protection is
// off because any origin is welcome.
import express from 'express';
import cors from 'cors';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { createServer } from './mcp.js';
import { seedIfEmpty, counts } from './db.js';

const PORT = process.env.PORT || 3000;

if (seedIfEmpty()) {
  console.log('Seeded fresh database with Luna Noodles demo data.');
}
console.log('Database counts:', JSON.stringify(counts()));

const app = express();
app.use(cors({ exposedHeaders: ['mcp-session-id'] }));
app.use(express.json({ limit: '100kb' }));

app.get('/', (req, res) => {
  res.type('text/plain').send(
    `Luna Noodles CRM — a headless demo CRM served over the Model Context Protocol.

This is a PUBLIC classroom demo. Anyone can read and write every record.
Do not enter real personal data — fictional businesses and people only.

Connect any MCP client (Streamable HTTP) to:  POST ${req.protocol}://${req.get('host')}/mcp

Tools: list_clients, list_contacts, list_opportunities,
       create_client, create_contact, create_opportunity,
       convert_opportunity_to_customer

Luna Noodles is a fictional family-run noodle truck in Charleston, SC.
`
  );
});

app.post('/mcp', async (req, res) => {
  const server = createServer();
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined, // stateless
    enableJsonResponse: true, // plain JSON responses instead of SSE frames
  });
  res.on('close', () => {
    Promise.resolve(transport.close()).catch(() => {});
    Promise.resolve(server.close()).catch(() => {});
  });
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (err) {
    console.error('MCP request failed:', err);
    if (!res.headersSent) {
      res.status(500).json({
        jsonrpc: '2.0',
        error: { code: -32603, message: 'Internal server error' },
        id: null,
      });
    }
  }
});

// Stateless servers have no sessions to resume or delete.
const methodNotAllowed = (_req, res) => {
  res.status(405).json({
    jsonrpc: '2.0',
    error: { code: -32000, message: 'Method not allowed. This stateless server only accepts POST /mcp.' },
    id: null,
  });
};
app.get('/mcp', methodNotAllowed);
app.delete('/mcp', methodNotAllowed);

// Express error handler: malformed JSON, oversized bodies, anything thrown
// synchronously — reply cleanly and keep the process alive.
app.use((err, _req, res, _next) => {
  const status = err.status || err.statusCode || 500;
  if (!res.headersSent) {
    res.status(status).json({
      jsonrpc: '2.0',
      error: { code: -32700, message: `Request rejected: ${err.message}` },
      id: null,
    });
  }
});

const httpServer = app.listen(PORT, '0.0.0.0', () => {
  console.log(`Luna Noodles CRM MCP server listening on http://0.0.0.0:${httpServer.address().port}/mcp`);
});
