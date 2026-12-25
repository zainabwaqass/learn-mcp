import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "learn-mcp-step-02",
		// Today's date in UTC (not local time), so the deploy never sees a future date.
		// No nodejs_compat flag: Node.js compatibility is on by default from 2026-08-04.
		compatibilityDate: "2026-12-16",
		entrypoint,
		env: {
			// The notes live in Workers KV, which every copy of the Worker can read.
			// Namespace learn-mcp-step-02-notes, created with
			// `npx cf kv namespaces create --title learn-mcp-step-02-notes`.
			// Local dev and tests use a local KV store, not this namespace.
			NOTES: bindings.kv({ id: "b979b68bc0cb458d8576db27de58b051" }),
		},
	},
});
