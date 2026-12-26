Live URL: (not deployed yet; add the `/mcp` URL here after deploying)

# Step 03: Resources and prompts

## Why MCP prompts are rarely used today

`summarize_notes` is an MCP prompt: a message template that a person picks, often from a slash menu. Prompts are still in the 2026-07-28 spec and are not deprecated, but few servers offer them, and this step's README reports MCP's maintainers saying they have mostly fallen out of use. The reasons I can see in this server:

- **Someone has to know it exists.** A rep who types "what happened with my customers this week?" gets no help from the prompt. Only a person who opens the menu and picks it does.
- **The model can't choose it.** Prompts are user-controlled by design, so the model never reaches for one when it would help.
- **Clients show them differently.** The spec doesn't say how a client must present prompts, so the same prompt may be a slash command in one app, a menu item in another, or not shown at all.
- **It is only a message.** The whole text arrives at once when it is picked. It can't bring supporting files that load only if they are needed.

## How a skill served over MCP (step 10) differs

A skill is a folder with a `SKILL.md` file (a name, a description and instructions) and optional supporting files. With the Skills over MCP extension, the server lists its skills and serves their files as `skill://` resources.

| | MCP prompt | Skill over MCP |
| --- | --- | --- |
| **Who picks it** | The user, from a menu | Usually the model, by matching the request to the skill's name and description. The user can also pick it. The host app has the final say. |
| **When it loads** | All at once, when the user picks it | In stages: the name and description first, `SKILL.md` when the task needs it, supporting files only when they are used |
| **What it holds** | One or more messages, with simple text arguments | Instructions plus reference files, examples or scripts |
| **What the user must know** | That the prompt exists, and where the menu is | Nothing: a plain request is enough |

**Why it works better across clients.** A skill doesn't depend on each app building a prompt menu that people find and use. It is chosen from its description, the way tools are, so an ordinary request can trigger it in any client that supports skills. The same `SKILL.md` format is also used outside MCP, so one procedure can be reused in several places.

**The limit today.** That advantage needs client support, which is still arriving. When I checked the [MCP client matrix](https://modelcontextprotocol.io/extensions/client-matrix) on 2026-12-27, it listed ChatGPT's support for Skills over MCP as partial and had no entry for the Claude apps. The matrix is kept by the community, so it may be behind. Until support is common, the notes tools remain the path that works everywhere.

**What I would do for Stockroom.** Keep `summarize_notes` as the small example this step asks for, and move the weekly summary procedure into a skill in step 10.

Sources: [MCP prompts](https://modelcontextprotocol.io/specification/2026-07-28/server/prompts), [Skills over MCP](https://modelcontextprotocol.io/extensions/skills/overview).

## Reflection

(To write in my own words before tagging.)

- What I learned:
- What was hard and how I got past it:
- What I will learn next on my own:
