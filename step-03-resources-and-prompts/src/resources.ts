import {
	type McpServer,
	ResourceNotFoundError,
	ResourceTemplate,
} from "@modelcontextprotocol/server";
import { env } from "cloudflare:workers";
import { formatNote, getNote, listNotes, noteIdSchema } from "./notes.ts";

/**
 * The SDK builds the resources/list answer itself and drops any next-page
 * cursor, so a client can't ask for a second page. We list the newest notes
 * only; older ones are still readable at note://{id} and through list_notes.
 */
const MAX_LISTED_NOTES = 50;

/**
 * Publishes every note as a read-only resource at note://{id}. The model calls
 * tools, but it is the host app or the user who chooses a resource to attach.
 */
export function registerResources(server: McpServer): void {
	server.registerResource(
		"note",
		new ResourceTemplate("note://{id}", {
			list: async () => {
				const { notes } = await listNotes(env.NOTES, { limit: MAX_LISTED_NOTES });
				return {
					resources: notes.map((note) => ({
						uri: `note://${note.id}`,
						name: note.title,
						title: note.title,
						annotations: { lastModified: note.createdAt },
					})),
				};
			},
		}),
		{
			title: "Account note",
			description: "One sales rep's account note, as text, with its title, tags and date.",
			mimeType: "text/plain",
		},
		async (uri, { id }) => {
			// The URI comes from the client, so check the id before using it as a KV key.
			const parsed = noteIdSchema.safeParse(id);
			const note = parsed.success ? await getNote(env.NOTES, parsed.data) : null;
			if (!note) throw new ResourceNotFoundError(uri.href);
			return { contents: [{ uri: uri.href, mimeType: "text/plain", text: formatNote(note) }] };
		},
	);
}
