# Host it yourself

Ply runs on your own server, with Postgres as its database and RustFS for files. Everything is free, and your work stays with you.

## With Docker Compose

You need a server with Docker. Get the code first:

```bash
git clone https://github.com/awade12/ply.git
cd ply
```

Put these in a file called `.env`, next to `compose.yaml`:

```bash
APP_URL=https://ply.your-domain.com
AUTH_SECRET=
DATABASE_PASSWORD=
```

- `APP_URL` is the address people open. Ply uses it in sign-in links, so it has to match exactly.
- `AUTH_SECRET` needs at least 32 random characters. `openssl rand -hex 32` makes one.
- `DATABASE_PASSWORD` can be any long password. Use only letters and numbers, because it becomes part of an address. `openssl rand -hex 24` makes one.

Then start it:

```bash
docker compose up -d
```

The first start takes a few minutes, because it builds the app. After that, Ply answers on port 3000.

## Your own domain

Point your domain at the server, and put something in front of Ply that adds `https`. [Caddy](https://caddyserver.com) does it with three lines:

```
ply.your-domain.com {
  reverse_proxy localhost:3000
}
```

nginx and Traefik work too. Passkeys and notifications only work over `https`.

## With Coolify

1. Create a Postgres 18 database and turn on scheduled backups.
2. Create an application from this repository using the `Dockerfile`, with port 3000.
3. Set `DATABASE_URL`, `APP_URL` and `AUTH_SECRET`, and `SIGN_UP_EMAILS` if it isn't for everyone.
4. Set the health check path to `/api/health`.
5. To add files to issues, set up [storage](#files) too.

## Email

People sign in with a link that arrives by email, so set up sending before you invite anyone in. Until then, sign-in links are only printed in the server's log. With Docker Compose, `docker compose logs app` shows them.

| Setting          | What it is                                                                                      |
| ---------------- | ----------------------------------------------------------------------------------------------- |
| `RESEND_API_KEY` | A key from [resend.com](https://resend.com). The easiest way to send email                      |
| `SMTP_URL`       | Your own mail server instead, like `smtps://name:password@mail.example.com:465`                 |
| `MAIL_FROM`      | Who emails come from, like `Ply <ply@example.com>`. With Resend, verify that domain there first |

Ply emails sign-in links, invites and moves. If both are set, Resend is used.

## Files

Files that people add to issues are kept in storage next to the database. Docker Compose starts [RustFS](https://rustfs.com) for that by itself, and there's nothing to set up. It has no address of its own: every file goes through Ply, which checks who is asking.

Without Docker Compose, run RustFS or use any other storage that speaks S3, and tell Ply where it is:

| Setting              | What it is                                                           |
| -------------------- | -------------------------------------------------------------------- |
| `STORAGE_URL`        | Its address, like `http://storage:9000`. Leave it empty for no files |
| `STORAGE_ACCESS_KEY` | The name of the key                                                  |
| `STORAGE_SECRET_KEY` | The key's secret                                                     |
| `STORAGE_BUCKET`     | Where in the storage files go. Normally `ply`, and made when missing |
| `STORAGE_REGION`     | Only if your storage asks for one. Normally `us-east-1`              |
| `MAX_FILE_MB`        | The largest file someone can add, in megabytes. Normally 100         |

In Coolify, add the image `rustfs/rustfs:1.1.0` with a volume at `/data`, on the same network as Ply and without a domain. Set its `RUSTFS_ACCESS_KEY` and `RUSTFS_SECRET_KEY` to the same values you give Ply.

If you raise `MAX_FILE_MB`, check what stands in front of Ply as well. nginx allows 1 MB until you change `client_max_body_size`, and Cloudflare's free plan stops at 100 MB.

## Notifications on iPhones

The [iPhone app](iphone-app.md) can tell people about their next move while it's closed. Your Ply sends those messages straight to Apple, so no other company sees them. Apple only accepts them from whoever signs the app, so this is for an app you [build yourself](iphone-app.md#build-it) with a paid Apple Developer account.

1. On [developer.apple.com](https://developer.apple.com/account/resources/authkeys/list), open **Keys** and make one with **Apple Push Notifications service** turned on. For its environment, choose both.
2. Download the key. Apple lets you do that once, so keep the file somewhere safe.
3. Tell Ply about it:

| Setting             | What it is                                                         |
| ------------------- | ------------------------------------------------------------------ |
| `APPLE_PUSH_KEY`    | The text in the file, on one line. The line breaks may be left out |
| `APPLE_PUSH_KEY_ID` | The key's ID, 10 characters. It's also in the file's name          |
| `APPLE_TEAM_ID`     | Your team's ID, 10 characters, under **Membership details**        |
| `APPLE_APP_ID`      | The app's `bundleIdentifier`. Normally `com.wadeholdings.ply`      |

Without these, everything else in the app works and it doesn't offer notifications.

## Sign in with GitHub

Create an OAuth app in GitHub, with `https://ply.your-domain.com/api/auth/callback/github` as its callback address. Then set `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`. Leave them empty to hide the button.

## Every setting

| Setting                                    | What it does                                                               |
| ------------------------------------------ | -------------------------------------------------------------------------- |
| `APP_URL`                                  | The address people open                                                    |
| `AUTH_SECRET`                              | Protects sign-ins, webhooks and AI keys. Keep it the same between updates  |
| `DATABASE_PASSWORD`                        | The password of the database that Docker Compose starts                    |
| `DATABASE_URL`                             | Your own Postgres, when you don't use Docker Compose                       |
| `PORT`                                     | The port Ply answers on. Normally 3000                                     |
| `RESEND_API_KEY`, `SMTP_URL`, `MAIL_FROM`  | [Sending email](#email)                                                    |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | [Signing in with GitHub](#sign-in-with-github)                             |
| `STORAGE_URL` and the rest                 | [Where files are kept](#files)                                             |
| `APPLE_PUSH_KEY` and the rest              | [Notifications on iPhones](#notifications-on-iphones)                      |
| `SIGN_UP_EMAILS`                           | [Who can join](#who-can-join) without an invite                            |
| `WEBHOOKS_CAN_REACH_PRIVATE`               | Set it to `true` to let webhooks reach tools in your own network, like n8n |
| `CLAUDE_API_URL`                           | Where the Ply agent reaches Claude, if you use a gateway of your own       |

After changing a setting, run `docker compose up -d` again.

## Who can join

Anyone who can open your Ply can create an account and a workspace of their own. They can't see yours unless you invite them.

To keep it to your team, set `SIGN_UP_EMAILS`:

```bash
SIGN_UP_EMAILS=you@your-domain.com,@your-company.com
```

- Those people, and everyone at that company, can create an account.
- Anyone else needs an invite. You send those in Settings, under Members.
- People who already have an account can still sign in.

## If something is wrong

- **It doesn't start.** `docker compose logs app` says which setting to check.
- **The sign-in link opens the wrong address.** Set `APP_URL` to the address you really use, and ask for a new link.
- **No email arrives.** If you set `SIGN_UP_EMAILS`, the address has to be on it, invited, or have an account. Otherwise look in the log for the reason, and check that `MAIL_FROM` is on a domain you verified.
- **Changes from others don't appear by themselves.** Something in front of Ply is holding back live updates. Turn off response buffering there.
