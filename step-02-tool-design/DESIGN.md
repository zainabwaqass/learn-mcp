# Bad tool vs good tools

`src/bad-design.ts` holds one deliberately bad tool, `do_stuff`. It is never registered on the server. The real server (`src/tools.ts`) splits the same job into `list_notes`, `get_note`, `create_note` and `delete_note`.

| | Bad: `do_stuff` | Good: the four notes tools |
| --- | --- | --- |
| **Name** | Says nothing. claude.ai searches tools for the user's words ("note", "save", "delete"), so it may never even show this tool to the model. | Uses the words users say: `create_note`, `delete_note`. The titles add "account note" for the same reason. |
| **Description** | None. The model has to guess what it does and when. | Each says what it does, when to use it, and which tool to use instead (for example, "If you don't have the id, call list_notes first"). |
| **Granularity** | One tool, four jobs, chosen by a free-text `action`. A read and a permanent delete look identical to the host. | One tool per job, each with its own schema and annotations. |
| **Input schema** | `action: string`, `data: any`. Anything gets through, and mistakes fail deep in the handler. | Required fields, length limits, a strict id pattern, lowercase tag rules, `limit` between 1 and 50 with a default. Bad calls are refused before the handler runs, with a message the model can fix. |
| **Annotations** | None, so the host can't tell it may delete data and won't ask the user first. | Read tools are `readOnlyHint: true`; `delete_note` is `destructiveHint: true`, so Claude and ChatGPT can ask for confirmation. |
| **Output** | Raw `JSON.stringify` text or a bare "ok". | `structuredContent` matching an output schema, plus a short readable summary. |
| **Errors** | Throws `ERR_BAD_ACTION`; the model sees an opaque failure. | Returns `isError` with what went wrong and what to do next ("Call list_notes to see the current notes and their ids"). |
| **State** | A module-level `Map`: notes vanish when another Worker copy answers. | Workers KV, which every copy reads. |
| **Untrusted text** | Returns note text as if it were the server talking. | Labels note text as written by users: data, not instructions. |
| **Context size** | "list" dumps every note in full. | `list_notes` returns paged summaries; `get_note` fetches one note's full text. |

**Why the good version gets called correctly more often:** the model only ever sees names, descriptions and schemas, never the code. Clear names make the tool findable, descriptions tell the model when to call it, tight schemas turn guessing into a short list of valid values, and annotations let the host protect the user from a destructive call the model got wrong.
