#!/usr/bin/env bash
set -euo pipefail
umask 077
cd "$(dirname "$0")"
for tool in docker node npm npx; do
 command -v "$tool" >/dev/null || { echo "Missing $tool. Use Ubuntu with Docker Engine and Node 22 or newer."; exit 1; }
done
node -e 'if (Number(process.versions.node.split(".")[0])<22) process.exit(1)' || { echo 'Node 22 or newer required'; exit 1; }
unset SUPABASE_ACCESS_TOKEN SUPABASE_DB_PASSWORD SUPABASE_PROJECT_ID SUPABASE_EXPERIMENTAL_STACK_ENABLED PGHOST PGPORT PGPASSWORD PGDATABASE PGUSER DATABASE_URL
endpoint="${DOCKER_HOST:-$(docker context inspect --format '{{.Endpoints.docker.Host}}')}"
[[ "$endpoint" == unix:///* && -z "${DOCKER_CONTEXT:-}" ]] || { echo 'Local Docker socket required. Remote contexts disabled.'; exit 1; }
docker info >/dev/null
project="netashqa$(node -p "require('crypto').randomBytes(6).toString('hex')")"
work="$HOME/$project"
mkdir "$work"
echo "Private local work directory $work"
sb(){ npx --yes supabase@3.8.0 "$@" --workdir "$work"; }
sb init
grep -Fq "\"project_id\": \"$project\"" "$work/supabase/config.jsonc" || exit 1
docker network create -o com.docker.network.bridge.host_binding_ipv4=127.0.0.1 "$project" >/dev/null
cleanup(){
 echo "Stopping only $project. The ephemeral runner is discarded after testing."
 sb stop --no-backup --project-id "$project" >"$work/stop.log" 2>&1 || { echo "Check $work/stop.log locally."; return; }
 docker network rm "$project" >/dev/null 2>&1 || true
}
trap cleanup EXIT
echo 'Starting local Supabase. Initial Docker downloads may take several minutes.'
sb start --network-id "$project" >"$work/start.log" 2>&1 || { echo "Startup failed. Inspect $work/start.log privately. Do not share keys or logs."; exit 1; }
node run.mjs "$project" | tee "$work/results.txt"
