# Security

## Report a problem

Please don't open a public issue. [Report it privately on GitHub](https://github.com/awade12/ply/security/advisories/new) instead. Only the people who look after Ply can see it.

Tell us:

- what someone could do with it;
- the steps to make it happen;
- which version you used, such as the commit.

We'll answer as soon as we can, tell you what we find, and thank you in the fix if you'd like. Please give us time to fix it before you share it.

Only test on a Ply that you run yourself.

## Which versions get fixes

Fixes go into the newest version on `main`. [Updating](docs/start/update-and-back-up.md) takes one command.

## Keep your own Ply safe

- Put it behind `https`.
- Keep `AUTH_SECRET` and `DATABASE_PASSWORD` private, and don't reuse them anywhere.
- Leave `WEBHOOKS_CAN_REACH_PRIVATE` empty unless you need it. It lets anyone who can add a webhook send requests into your network.
- Anyone who can open your Ply can create an account and a workspace of their own. They can't see yours. For a private Ply, keep it on your own network or a VPN.
