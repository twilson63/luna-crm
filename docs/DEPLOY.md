# Deploying the Luna Noodles CRM to Render

The app is a single Node.js web service with a SQLite file on a persistent
disk. Two ways to deploy — the Blueprint path is the short one.

> **Paid plan required.** Persistent disks are not available on Render's free
> tier; `render.yaml` uses the `starter` plan. If you must stay on the free
> tier, delete the `disk:` block and the `DATABASE_PATH` env var — the
> database then lives on ephemeral storage and reseeds itself with fresh demo
> data on every restart, which is acceptable for a classroom demo.

## Option A — Blueprint (recommended)

1. Push this repository to GitHub (or GitLab/Bitbucket).
2. In the [Render dashboard](https://dashboard.render.com): **New → Blueprint**.
3. Connect the repository. Render reads `render.yaml` and proposes one web
   service (`luna-noodles-crm`) with a 1 GB disk mounted at `/var/data`.
4. Click **Apply**. First deploy takes a couple of minutes.
5. Your MCP endpoint is `https://<your-service>.onrender.com/mcp`.

## Option B — Manual dashboard setup

1. **New → Web Service**, connect the repository.
2. Settings:
   - Runtime: **Node**
   - Build command: `npm ci`
   - Start command: `npm start`
   - Instance type: **Starter** (or any paid plan — disks need one)
   - Health check path: `/`
3. Environment variables:
   - `NODE_VERSION` = `22.22.0` (required — `node:sqlite` needs ≥ 22.13)
   - `DATABASE_PATH` = `/var/data/crm.db`
4. **Disks → Add Disk**: name `crm-data`, mount path `/var/data`, size 1 GB.
5. Create the service and wait for the first deploy.

## Verify the deploy

```bash
# Landing page (also the health check)
curl https://<your-service>.onrender.com/

# MCP handshake
curl -s -X POST https://<your-service>.onrender.com/mcp \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-03-26","capabilities":{},"clientInfo":{"name":"curl","version":"0"}}}'
```

**Verify persistence:** create a client through any MCP client, then in the
Render dashboard run **Manual Deploy → Restart**. The client you created
should still be there afterwards (the seed only runs when the database is
empty).

## Resetting the demo data (instructor)

Anyone can write to this CRM, so occasionally you'll want a clean slate:

1. Open the service in the Render dashboard → **Shell** tab.
2. Run `rm /var/data/crm.db*` (removes the database plus its WAL/SHM files).
3. **Manual Deploy → Restart**. On boot the app finds no database and
   reseeds the original Luna Noodles demo data.

## Operational notes

- A service with a disk attached runs as a **single instance** and cannot
  scale horizontally — fine for a classroom.
- Deploys of disk-backed services are **restarts, not zero-downtime** —
  students may see a brief connection error during a redeploy.
- There are no secrets in this deployment; both env vars are plain config.
