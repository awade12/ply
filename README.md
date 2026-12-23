<p align="center">
  <img src="apps/web/public/icons/ply.svg" alt="" width="72">
</p>

<h1 align="center">Ply</h1>

<p align="center">
  A free issue tracker you host yourself, where people and agents take turns.<br>
  It always shows whose move it is.
</p>

<p align="center">
  <a href="docs/start/host-it-yourself.md">Host it</a> ·
  <a href="docs/start/welcome.md">Docs</a> ·
  <a href="docs/connect/api.md">API</a> ·
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

![Ply's front page, with the app showing issues and whose move each one is](.github/pictures/ply.png)

I made Ply because I wanted a tracker I didn't have to pay for, and could host myself. I use it every day in my studio. It's time you had something that feels good, too.

In chess, one player's turn is called a ply.

## What it does

- **Moves.** One person holds an issue at a time. When it becomes yours, Ply tells you and says what's needed.
- **Issues and boards.** Labels, due dates, sub-issues, saved views, templates and issues that come back by themselves.
- **Cycles, Sort and Recap.** Plan a stretch of work, go through what nobody has yet, and look back on the week. Turn off what a team doesn't need.
- **Roadmap.** Choose which issues people should know about. The page keeps itself up to date, and you can make it public.
- **Notes.** Write plans and meeting notes next to the work they belong to, or draw on a board together.
- **Claude and other AI apps.** They connect over MCP and work as you. An agent can also hold issues of its own.
- **API and webhooks.** Build your own scripts, and let other tools know when something changes.
- **Bring your work.** Import from Linear, with each team kept separate.

Everything is included. There are no locked features or limits on people.

## Host it

You need a server with [Docker](https://docs.docker.com/get-docker/).

```bash
git clone https://github.com/awade12/ply.git
cd ply
printf 'APP_URL=http://localhost:3000\nAUTH_SECRET=%s\nDATABASE_PASSWORD=%s\n' "$(openssl rand -hex 32)" "$(openssl rand -hex 24)" > .env
docker compose up -d
```

Open http://localhost:3000 and create your account. Until you set up email, the sign-in link is in the log:

```bash
docker compose logs app
```

[The hosting guide](docs/start/host-it-yourself.md) covers your own domain, email and every setting. [Updates and backups](docs/start/update-and-back-up.md) covers the rest.

## Work on it

You need Node 24 or newer, pnpm and Postgres 18.

```bash
pnpm install
sed "s|^AUTH_SECRET=.*|AUTH_SECRET=$(openssl rand -hex 32)|" .env.example > .env
pnpm database:start
pnpm dev
```

Open http://localhost:5173. [Run Ply on your computer](docs/build/run-it-locally.md) explains each step, and [How Ply works](docs/build/how-ply-works.md) shows where things are.

## Help and ideas

- Something broken, or an idea? [Open an issue](https://github.com/awade12/ply/issues).
- Found a security problem? [Report it privately](SECURITY.md).
- Want to change something? Start with [the contributing guide](CONTRIBUTING.md).

## Licence

Ply is source available under the [Functional Source License](LICENSE.md) (FSL-1.1-ALv2). In plain words:

- **You can** use it for free, host it for your team or company, read the code and change it.
- **You can** help a client set it up and be paid for that work.
- **You can't** sell Ply, or offer it or something much like it as a commercial product or service.
- **After two years,** each version also becomes available under the Apache License 2.0, which is open source.

This is a summary. [The licence](LICENSE.md) is what counts. The name Ply and its logo aren't covered by it.

Copyright 2026 Wade Holdings Group LLC.
