# Claude and other AI apps

Connect Claude, or any app that supports MCP, and it can work in Ply for you. There is no key to copy.

To ask for things inside Ply itself, use the [Ply agent](ply-agent.md).

## Claude Code

Run this in a terminal:

```bash
claude mcp add --transport http --scope user ply https://ply.example.com/api/mcp
```

Then type `/mcp` in Claude Code and sign in. Your browser opens and asks before anything connects.

## Any other app

Add this address wherever the app asks for an MCP server:

```
https://ply.example.com/api/mcp
```

Apps that run on someone else's servers, like Claude on the web, can only reach a Ply that is on the internet.

## What it can do

The app works as you, in the workspace you choose, and sees only what you see. History shows its name next to yours.

- **Issues:** find, create, change, comment on, react to comments, pass and delete them. Save one as a template and start from it. Open the pictures, PDFs and text files on them, up to 3 MB, and add text files like a report or a CSV.
- **Notes:** read, write and move them, in a project or for the whole workspace. It can also put them in order, change their icon, turn covers on or off, and bring deleted ones back.
- **Boards:** see what's on a board, what the arrows connect and which things are issues, start a new one, and add, move, change or remove things. It takes a turn like everyone else, so it can't draw while someone else does.
- **Plans:** projects, cycles and labels.
- **Roadmap:** put issues on a team's roadmap, take them off, and write what people read there.
- **Tidying up:** suggest answers for Sort, and write the summary in Recap.

Try asking:

- "What's my move in Ply?"
- "Make issues from these meeting notes and give them to the right people."
- "Start a new client issue for the bakery from our template."
- "Draw how sign-up works on a new board."
- "Suggest answers for Sort."

## Give an agent these docs

Every page here has a **Copy as Markdown** button. An agent can also read the pages itself:

- `https://ply.example.com/llms.txt` lists every page.
- `https://ply.example.com/llms-full.txt` has all of them in one file.
- Add `.md` to a page's address to get just that page.

## Disconnect

Open Settings, then Connections, and choose Disconnect. The app loses access at once.
