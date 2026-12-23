# Updates and backups

Ply keeps two things: its Postgres database, with your work and the pictures in it, and the files people added to issues. Back up both.

## Back up

With Docker Compose, this saves each in one file:

```bash
docker compose exec -T database pg_dump -U tracker -Fc tracker > ply.dump
docker compose exec -T storage tar -C /data -cf - . > ply-files.tar
```

In that order, every file the database knows is in the second one.

Do it every day, and keep a copy somewhere other than the server. Keep your `.env` file safe too.

## Update

Read [what changed](https://github.com/awade12/ply/tree/main/changelog) and back up first. Then get the new version and start it:

```bash
git pull
docker compose up -d --build
```

The bottom of every page in Settings shows which version is running. Anyone who has Ply open is asked to refresh once the new one is up.

Ply updates its own database when it starts. To go back to an older version, put back the backup you made before updating.

## Put a backup back

This replaces everything in Ply with what's in the files:

```bash
docker compose stop app
docker compose exec -T database pg_restore -U tracker -d tracker --clean --if-exists < ply.dump
docker compose exec -T storage tar -C /data -xf - < ply-files.tar
docker compose restart storage
docker compose start app
```

## Move to another server

1. Back up on the old server.
2. Set up Ply on the new one with the same `.env` file.
3. Put both backups back there.

If the address changes, change `APP_URL` too. People then need to add their passkeys again.

## If you change AUTH_SECRET

Nothing you wrote is lost, but everyone has to sign in again. Connected apps have to connect again, notifications need turning on again, every webhook gets a new secret, and keys for the Ply agent have to be pasted again.
