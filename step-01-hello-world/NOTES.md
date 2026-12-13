# Step 01 notes

**Live MCP URL:** https://learn-mcp-step-01.zainabwaqassn.workers.dev/mcp

## What I built

A minimal remote MCP server in TypeScript, running on Cloudflare Workers over Streamable HTTP, with no auth. It is served at `/mcp` by Cloudflare's stateless `createMcpHandler` and MCP SDK v2 (`@modelcontextprotocol/server`). Every other path returns 404.

- `src/index.ts` creates the handler once, at module level. Its factory builds a new `McpServer` and registers the tools on every request, so no request data is kept in module scope.
- `src/tools.ts` registers two read-only tools:
  - `greet`: takes a required `name` (1–100 characters) and returns `Hello, <name>! Welcome to learn-mcp.`
  - `get_time`: takes an optional IANA `timezone` (defaults to UTC) and returns the current date and time. A zone the runtime doesn't recognise gets a clear error.

## Run it locally

```
npm install
npm run dev
```

The local endpoint is `http://localhost:5173/mcp`. To inspect it, run `npx @modelcontextprotocol/inspector` in a second terminal, choose the Streamable HTTP transport, enter that URL, list the tools and call each one.

## Test it

```
npm test            # Vitest with @cloudflare/vitest-plugin
npm run typecheck   # cf workers types && tsc
```

- `test/index.test.ts` checks that paths other than `/mcp` return 404.
- `test/stateless.test.ts` sends 20 concurrent `tools/call` requests to `greet` with different names and checks that each reply has its own name.

## Deploy it

```
npx cf auth login   # approve in the browser
npm run deploy      # cf deploy
```

The Worker is named `learn-mcp-step-01`, and clients use the `workers.dev` URL above with `/mcp` at the end.

## Concurrency-test finding

To check what the stateless test really proves, I temporarily changed the server to one `McpServer` shared by all requests (created at module level), then deleted that experiment:

- **With the real `greet`, the shared server still passed the test.** `greet` finishes so fast that the 20 calls never overlap.
- **With `greet` slowed by up to 50 ms, 19 of 20 calls failed** with HTTP 500 (`-32603 Internal server error`). With a new server per request, all 20 succeeded.

So the test has a blind spot: it would not catch someone moving the server to module level while the tools stay this fast. In this SDK version, that mistake causes failed requests, not mixed-up names, because the library refuses to connect a server that is already in use. It would show up as soon as tools do slow work, such as database calls.

## Clients

- **Claude:** added as a custom connector and verified calling `greet`.
- ChatGPT: developer mode was not available on my account, so I could not add the connector; the server was verified live with direct MCP calls and in Claude.

## Practice

Practice: <!-- your answers, e.g. 1 B, 2 D, 3 A, ... -->

## Reflection

<!-- Three lines in your own words: -->
- What I learned:
- What was hard and how I got past it:
- What I will learn next on my own:
