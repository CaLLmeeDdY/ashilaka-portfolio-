#!/usr/bin/env bash
set -euo pipefail
# No external database URL or credentials. Postgres is reachable only via docker exec.
db=$(docker run -d --rm --network none -e POSTGRES_HOST_AUTH_METHOD=trust postgres:16-alpine)
trap 'docker rm -f "$db" >/dev/null' EXIT
sql(){ docker exec -i "$db" psql -X -qAt -v ON_ERROR_STOP=1 -U postgres "$@"; }
for i in {1..60}; do docker exec "$db" pg_isready -h 127.0.0.1 -U postgres >/dev/null && break; sleep 1; done
for file in staging/fixture.sql studio-business.sql staging/guards.sql staging/jobs.sql staging/check.sql; do sql < "$file"; done
for i in {1..12}; do
  sql -c "set role service_role; select netash_reserve('NS-staging-123',10000)" &
  jobs_list+=("$!")
done
for job in "${jobs_list[@]}"; do wait "$job"; done
test "$(sql -c 'select count(*) from netash_private.attempts')" = 1
sql -c 'create database restored'
docker exec "$db" pg_dump -Fc -U postgres postgres | docker exec -i "$db" pg_restore -U postgres -d restored --exit-on-error
sql -d restored < staging/check.sql
test "$(sql -d restored -c "select netash_reserve('NS-staging-123',10000)")" = f
echo 'PASS isolated restore, ownership and duplicate protection'

# Queued transaction batches on a disposable database, not hosted user concurrency.
for batch in 100 500 1000; do
  docker exec -i "$db" sh -c 'cat > /tmp/bench.sql' <<SQL
set role service_role;
select netash_reserve('NS-batch-$batch-' || gen_random_uuid()::text, 10000);
SQL
  docker exec "$db" pgbench -U postgres -n -c 20 -j 2 -t "$((batch/20))" -f /tmp/bench.sql postgres
  test "$(sql -c "select count(*) from netash_private.attempts where ref like 'NS-batch-$batch-%'")" = "$batch"
  echo "PASS $batch reservations across 20 database clients"
done
