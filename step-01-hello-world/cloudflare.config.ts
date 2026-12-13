import { defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "learn-mcp-step-01",
		// Today's date in UTC (not local time), so the deploy never sees a future date.
		// No nodejs_compat flag: Node.js compatibility is on by default from 2026-08-04.
		compatibilityDate: "2026-12-11",
		entrypoint,
	},
});
