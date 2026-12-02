#!/usr/bin/env bash
# Call a tool on the hosted Sauce MCP server without any client config.
# Usage: scripts/sauce-mcp.sh tools/list
#        scripts/sauce-mcp.sh tools/call '{"name":"get_job_details","arguments":{"job_id":"..."}}'
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
set -a; . "$ROOT/.env"; set +a
AUTH="$(printf '%s:%s' "$SAUCE_USERNAME" "$SAUCE_ACCESS_KEY" | base64)"
case "${SAUCE_REGION:-us-west-1}" in eu-central-1) R=EU_CENTRAL;; us-east-4) R=US_EAST;; *) R=US_WEST;; esac
METHOD="$1"; PARAMS="${2:-}"; [ -z "$PARAMS" ] && PARAMS="{}"
curl -s -X POST https://mcp.saucelabs.com \
  -H "Authorization: Basic $AUTH" -H "X-Sauce-Region: $R" \
  -H "Content-Type: application/json" -H "Accept: application/json, text/event-stream" \
  -d "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"$METHOD\",\"params\":$PARAMS}" \
  | sed -n 's/^data: //p'
