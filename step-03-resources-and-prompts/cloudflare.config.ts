import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "learn-mcp-step-03",
		// Step created 2026-12-26 (UTC). This is the newest date the installed Workers
		// runtime supports; a later one stops the tests and local dev from starting.
		// No nodejs_compat flag: Node.js compatibility is on by default from 2026-08-04.
		compatibilityDate: "2026-12-22",
		entrypoint,
		env: {
			// The notes live in Workers KV, which every copy of the Worker can read.
			// Namespace learn-mcp-step-03-notes, created with
			// `npx cf kv namespaces create --title learn-mcp-step-03-notes`.
			// Local dev and tests use a local KV store, not this namespace.
			NOTES: bindings.kv({ id: "47e79feb4d1d4290b6b262ce98aec776" }),
		},
	},
});
