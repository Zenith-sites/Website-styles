#!/usr/bin/env bash
# Local preview server for this site. Run on YOUR computer:
#   bash sites/dubai-best-agency/serve.sh [port]
# then open the printed address. (A server started in a cloud session is not
# reachable from your browser.)
cd "$(dirname "$0")" || exit 1
PORT="${1:-8000}"
echo "Before/after preview:  http://localhost:${PORT}/working/preview.html"
echo "Original page:         http://localhost:${PORT}/original/Dubai%20Best%20Agency%20_%20Zenith%20Group.html"
echo "(Ctrl+C to stop)"
exec python3 -m http.server "$PORT" --bind 127.0.0.1
