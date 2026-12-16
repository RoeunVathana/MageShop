#!/usr/bin/env bash
# RackNerd self-healing watchdog.
# Probes public HTTPS first, then restarts the existing Docker Compose services
# without rebuilding or touching named database/media volumes.
set -Eeuo pipefail

: "${RACKNERD_SSH_CONFIG:?RACKNERD_SSH_CONFIG is required}"

REPORT_FILE="${REPORT_FILE:-heal-report.md}"
HEALTH_URL="https://api.tyushop.blog/api/v1/health/ready"
FRONTEND_URL="https://tyushop.blog/"
: > "$REPORT_FILE"

log() { echo "[$(date -u +%H:%M:%S)] $*"; }
report() { echo "$*" >> "$REPORT_FILE"; }

probe_once() {
  local body
  body=$(curl -fsS --max-time 15 "$HEALTH_URL" || true)
  echo "$body" | jq -e '.status == "ok"' >/dev/null 2>&1 || return 1
  [[ "$(curl -sS -o /dev/null -w '%{http_code}' --max-time 15 "$FRONTEND_URL" || true)" == '200' ]]
}

probe() {
  local attempt
  for attempt in 1 2 3; do
    probe_once && return 0
    log "probe $attempt/3 failed"
    [[ "$attempt" -lt 3 ]] && sleep 10
  done
  return 1
}

remote_compose() {
  ssh -F "$RACKNERD_SSH_CONFIG" racknerd bash -s <<'REMOTE'
set -Eeuo pipefail
cd /opt/mageshop
test -f deploy/racknerd/mageshop.env
docker compose -f docker-compose.racknerd.yml up -d --no-build --force-recreate api frontend
REMOTE
}

wait_healthy() {
  local attempt
  for attempt in $(seq 1 18); do
    sleep 5
    probe_once && return 0
  done
  return 1
}

if probe; then
  log 'RackNerd frontend and API are healthy.'
  echo 'incident=false' >> "${GITHUB_OUTPUT:-/dev/null}"
  echo 'healthy=true' >> "${GITHUB_OUTPUT:-/dev/null}"
  exit 0
fi

INCIDENT=true
report '## 🚨 RackNerd service incident'
report "- Health URL: `$HEALTH_URL`"
report "- Detected: $(date -u '+%Y-%m-%d %H:%M UTC')"
report '- Action: restarted the API and frontend containers with the current images.'

log 'Restarting RackNerd API and frontend containers.'
if remote_compose; then
  report '- Restart command completed.'
else
  report '- ❌ Restart command failed.'
fi

if wait_healthy; then
  log 'RackNerd recovered after restart.'
  report '- ✅ **Recovered after restart.**'
  OVERALL_OK=true
else
  log 'RackNerd did not recover after restart.'
  report '- ❌ **Still unhealthy after restart — human attention required.**'
  OVERALL_OK=false
fi

echo "incident=$INCIDENT" >> "${GITHUB_OUTPUT:-/dev/null}"
echo "healthy=$OVERALL_OK" >> "${GITHUB_OUTPUT:-/dev/null}"
[[ "$OVERALL_OK" == true ]]
