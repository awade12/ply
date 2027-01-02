# How Ply works

One server, one database, a web app and an iPhone app, all in TypeScript. This page shows where things are and how a change travels.

## The parts

| Folder              | What's in it                                                           |
| ------------------- | ---------------------------------------------------------------------- |
| `apps/web`          | The app in the browser: React, TanStack Router and Query, Tailwind     |
| `apps/server`       | The API, sign-in, live updates, MCP and webhooks: Hono and Better Auth |
| `apps/mobile`       | The iPhone app: Expo, React Native and NativeWind                      |
| `packages/client`   | What the web and iPhone apps share: words, colors and changes          |
| `packages/contract` | The rules for every input, used by both sides: Zod                     |
| `packages/database` | Tables and migrations: Drizzle and Postgres                            |
| `docs`              | These pages. The app builds its help from them                         |

Code is grouped by topic. Everything about cycles in the app is in `apps/web/src/features/cycle`, and the server's side is in `apps/server/src/cycle`.

## How a change travels

Say you pass an issue to someone:

1. The app sends the change to the server and shows it right away.
2. The server checks the input with a schema from `packages/contract`, and checks that you belong to that workspace.
3. It saves the change and an event together, so there's never one without the other.
4. Postgres announces the event. Every open browser in the workspace hears it and gets the new version.
5. The next person gets a notification, and webhooks are sent.

History, live updates, notifications and webhooks all come from that one event. A new kind of change gets all four by calling `recordEvent`.

## Two doors for other programs

- **The API** at `/api/v1` is for scripts. Each endpoint is defined once, and that definition checks the input and writes the reference at `/api/v1/openapi.json`.
- **MCP** at `/api/mcp` is for AI apps. People sign in to connect one, and it can only do what they can.

The app's own routes aren't meant for scripts and can change at any time.

## What runs by itself

The server looks for repeating issues that are due, and sends webhooks again when they fail. There's no separate worker or queue to run.

## Send a change

[The contributing guide](https://github.com/awade12/ply/blob/main/CONTRIBUTING.md) explains how. `pnpm check` tells you if something doesn't fit.
