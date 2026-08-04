# Luna Noodles CRM — a headless CRM you talk to through MCP

Luna Noodles is a (fictional) family-run noodle truck in Charleston, SC —
founded in 2021 by Luna, who pulls the noodles; Chef Ken, who guards the
broth; Mai, who runs the window; and Tom, who runs everything else. Business
is good: a second truck is being built and there's a brick-and-mortar
"noodle lab" on the horizon. This CRM tracks the accounts that keep the
wheels rolling — breweries hosting residencies, corporate lunch contracts,
wedding venues, festival organizers.

There is **no app and no login**. The entire CRM is seven tools on an MCP
server. You connect an AI client to it and work the pipeline by talking.

> ⚠️ **This is a public, shared, anonymous demo.** Everyone in class reads
> and writes the same database. Never enter real names, emails, phone
> numbers, or company data — fictional entries only. The instructor can
> reset the data at any time.

## Connect

Your instructor will give you the server URL. It looks like:

```
https://<service-name>.onrender.com/mcp
```

**Claude (web or desktop)** — requires a paid Claude plan for custom
connectors: *Settings → Connectors → Add custom connector*, paste the URL
above, and start a new conversation.

**Claude Code** (works on any plan):

```bash
claude mcp add --transport http luna-crm https://<service-name>.onrender.com/mcp
```

**MCP Inspector** (no account needed — good for seeing the raw protocol):

```bash
npx @modelcontextprotocol/inspector
# Transport: Streamable HTTP · URL: https://<service-name>.onrender.com/mcp
```

**Any other MCP client** that speaks Streamable HTTP: point it at the same
URL. Raw protocol, if you're curious:

```bash
curl -s -X POST https://<service-name>.onrender.com/mcp \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'
```

## The seven tools

| Tool | Arguments | What it does |
|---|---|---|
| `list_clients` | — | All business accounts, with `prospect`/`customer` status |
| `list_contacts` | — | All people, each linked to their client |
| `list_opportunities` | — | All deals: `open`, `won`, or `lost` |
| `create_client` | `name`, optional `status`, `business_type`, `city`, `notes` | Add a business (starts as a prospect) |
| `create_contact` | `client_id`, `name`, optional `role`, `email`, `phone` | Add a person to a client |
| `create_opportunity` | `client_id`, `title`, optional `description`, `value_usd`, `expected_close_date` | Add an open deal for a client |
| `convert_opportunity_to_customer` | `opportunity_id` | Mark an open deal **won** and promote its client to **customer** — one transaction |

## Try these prompts

- *"Which opportunities are still open, and what are they worth in total?"*
- *"Harborview Tech Park just signed the lunch-rotation pilot — convert that
  opportunity and show me their updated record."*
- *"Add a new prospect: a rooftop bar on King Street that wants a Thursday
  residency. Give them a contact and a $6,000 opportunity."*
- *"Who's the biggest open deal with, and who do we call there to close it?"*

## Run it locally

```bash
npm install
npm start          # serves http://localhost:3000/mcp
npm test           # unit tests (isolated temp database)
npm run smoke      # boots a throwaway server and runs the full student journey
```

The SQLite database lives at `./data/crm.db` (created and seeded on first
start). Delete the file and restart for a fresh seed. Requires Node ≥ 22.13.

## Deploy

See [docs/DEPLOY.md](docs/DEPLOY.md) for the Render setup — one web service,
one 1 GB persistent disk, two env vars, no secrets — including how to verify
persistence and reset the demo data.
