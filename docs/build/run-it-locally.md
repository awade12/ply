# Run Ply on your computer

For changing Ply's code. If you only want to use it, [host it yourself](../start/host-it-yourself.md) instead.

## What you need

- Node 24 or newer
- [pnpm](https://pnpm.io/installation)
- Postgres 18, with its commands in your terminal. On a Mac, use `brew install postgresql@18`

## Start it

```bash
git clone https://github.com/awade12/ply.git
cd ply
pnpm install
sed "s|^AUTH_SECRET=.*|AUTH_SECRET=$(openssl rand -hex 32)|" .env.example > .env
pnpm database:start
pnpm dev
```

Open `http://localhost:5173`. Sign-in links are printed in the terminal, and the sign-in page has a button for them too.

`pnpm database:start` runs a private Postgres inside the project, on port 5439, so it leaves any other database alone. Prefer Docker? Use this instead:

```bash
docker run -d --name ply-database -p 5439:5432 -e POSTGRES_USER=tracker -e POSTGRES_HOST_AUTH_METHOD=trust postgres:18-alpine
docker exec ply-database createdb -U tracker tracker_test
```

## Try it with sample work

```bash
pnpm demo
```

This opens a second copy at `http://127.0.0.1:3200`, with a made-up team and its own database. Sign in as `sana@example.com`. Add `--fresh` to put the sample work back.

To try files on issues too, run `pnpm storage:start` first. It needs Docker, and starts a private [RustFS](https://rustfs.com) on port 9020. For `pnpm dev`, fill in the `STORAGE_` settings in `.env` as it says there.

## The iPhone app

It's in `apps/mobile`, and needs a Mac with Xcode. [Ply on your iPhone](../start/iphone-app.md#build-it) says how to start it. To try it with sample work, run `pnpm demo` and sign in at `127.0.0.1:3200`.

## Commands

| Command                  | What it does                                        |
| ------------------------ | --------------------------------------------------- |
| `pnpm dev`               | Runs Ply, and updates it as you change the code     |
| `pnpm demo`              | Runs a copy with sample work                        |
| `pnpm check`             | Runs every check: style, structure, types and tests |
| `pnpm fix`               | Fixes formatting                                    |
| `pnpm build`             | Builds the app for a server                         |
| `pnpm storage:start`     | Starts a place for files on issues, in Docker       |
| `pnpm database:generate` | Makes a migration after you change a table          |

The tests need the database from `pnpm database:start`, and use a separate one inside it.
