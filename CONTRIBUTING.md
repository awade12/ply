# Contributing to Ply

Thank you for helping. Bug reports, ideas, docs and code are all welcome.

## Before you write code

For a small fix, go ahead and open a pull request. For anything bigger, [open an issue](https://github.com/awade12/ply/issues) first, so we can agree on it before you spend your time.

Ply stays small on purpose. A good change makes it clearer whose move it is, or takes work away from people. We may say no to a well-made feature that doesn't do either.

## Make a change

1. [Run Ply on your computer](docs/build/run-it-locally.md), and make a branch from `main`. Name it after the change, like `feature/export-issues`, `fix/slow-search` or `docs/backups`.
2. Read [How Ply works](docs/build/how-ply-works.md) to find your way around, and follow the style of the code next to yours.
3. Make the change, with a test when it changes what Ply does.
4. If people will notice it, update its page in [docs](docs). The app shows those same pages as its help.
5. Add a line to the [changelog](#the-changelog).
6. Run `pnpm fix`, then `pnpm check`. Both must pass.
7. Open a pull request that says what changed and why. Add a picture if it changes how something looks.

Keep each pull request to one thing.

Nobody pushes to `main` directly, us included. A pull request is merged as one commit once its check passes.

### The changelog

Each version has a file in [changelog](changelog), like `1.1.md`. Add your line to the one that says "Not released yet". If there isn't one, start the next version.

- Put it under **New**, **Better**, **Fixed** or **Behind the scenes**.
- Say what's different for the person using Ply, in plain words.
- If they have to do something when they update, say so under **Before you update**, at the top.

On release, "Not released yet" becomes the date, like `Released 2026-01-31`. After that the file only changes to correct a mistake.

### Changes that need extra care

- **The database.** Never edit a migration that's already in `main`. Change the table, then run `pnpm database:generate`.
- **The API and webhooks.** Other people build on `/api/v1`. It can gain things, but nothing may be removed, renamed or change meaning.
- **Access.** Every route checks who's asking. Someone outside a workspace gets "not found".

## Using AI

You can use AI tools to help. Read and test what they write first, because you're the one answering for it.

## Your work and the licence

Ply is owned by Wade Holdings Group LLC and shared under the [Functional Source License](LICENSE.md). By opening a pull request, you agree that:

- you wrote the contribution, or have the right to give it to us;
- you keep the copyright to it;
- you give Wade Holdings Group LLC a permanent, worldwide, free and irrevocable right to use, change, share and sublicense it as part of Ply, under this licence or any other, along with any patents of yours that it needs.

If your employer owns what you make, ask them first.

## Be kind

Talk about the work, not the person. Assume people mean well, and be patient with those who are new. We remove comments that insult or harass, and block people who keep doing it.
