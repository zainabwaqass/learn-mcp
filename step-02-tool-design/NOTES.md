Live URL: https://learn-mcp-step-02.zainabwaqassn.workers.dev/mcp

# Step 02: Designing good tools

**Done when:** the four notes tools (list, get, create, delete) are stored in Workers KV, deployed as learn-mcp-step-02, and Claude and ChatGPT pick the right tool for plain-language requests without me naming it.

## What I built

The step 01 server, copied and turned into a notes toolset for Stockroom's sales reps:

- `list_notes`: newest first, paged (1 to 50 per page, with a cursor), returning short summaries without the full text.
- `get_note`: one note in full, by id.
- `create_note`: title, body and up to 5 lowercase tags.
- `delete_note`: permanent delete, marked `destructiveHint: true` so the host can ask before running it.

Notes are stored in Workers KV (binding `NOTES`), not in the Worker's memory. Every tool returns `structuredContent` that matches an output schema, plus a short text summary. Missing notes and bad input return an error that tells the model what to do next (for example, "call list_notes"). Note text is labelled as written by users, to be treated as data, not instructions.

`src/bad-design.ts` is a deliberately bad version (`do_stuff`) that is never registered. `DESIGN.md` compares the two.

## Choices

- **Ids start with an inverted timestamp**, so KV's key order lists the newest notes first without reading every note.
- **Each KV key carries a small summary as metadata**, so `list_notes` never fetches full note text.
- **`env` comes from `cloudflare:workers`**, because the stateless handler's factory isn't given the Worker's env. Reading a binding from it keeps no request data.
- **No company prefix on keys yet**, because there's no sign-in until step 4. Keys will move to `org:<orgId>:note:<id>` when tenants arrive.

## How to run, test and deploy

```bash
npm install
npm test            # 7 tests: listing and annotations, create/get/list/delete, paging, errors, bad input, 20 concurrent creates
npm run typecheck
npm run dev         # then the MCP Inspector at http://localhost:<port>/mcp
npx cf kv namespaces create learn-mcp-step-02-notes   # once; paste the id into cloudflare.config.ts
npm run deploy
```

## Clients

- **Claude:** I asked "Note down that I called Ali at Karachi Foods..." and Claude chose create_note by itself. Screenshot: claude.png.
- **ChatGPT:** Developer mode wasn't available on my account, so I couldn't test it in ChatGPT.


## Reflection

- What I learned: Clear tool names and descriptions decide whether the model picks the right tool.
- What was hard and how I got past it: Creating the KV namespace; the command needed --title to work.
- What I will learn next on my own: How sign-in works, so each company only sees its own notes.
