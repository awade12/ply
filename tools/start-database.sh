# Runs a private Postgres in .data, using the Postgres already on this machine.
set -e
export LC_ALL="${LC_ALL:-en_US.UTF-8}"
cd "$(dirname "$0")/.."
folder="$PWD/.data/postgres"
if [ ! -d "$folder" ]; then
  mkdir -p .data
  initdb -D "$folder" -U tracker --auth=trust >/dev/null
fi
pg_ctl -D "$folder" status >/dev/null 2>&1 ||
  pg_ctl -D "$folder" -w -l "$PWD/.data/postgres.log" -o "-p 5439 -h localhost -k ''" start
for name in tracker tracker_test; do
  psql -h localhost -p 5439 -U tracker -d postgres -tAc "select 1 from pg_database where datname='$name'" |
    grep -q 1 || createdb -h localhost -p 5439 -U tracker "$name"
done
echo "Postgres is ready on port 5439"
