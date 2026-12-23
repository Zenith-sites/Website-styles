#!/usr/bin/env bash
# Local preview server for this site. Run on YOUR computer:
#   bash sites/b2b4c/serve.sh [port]
# then open the printed address. (A server started in a cloud session is not
# reachable from your browser.)
cd "$(dirname "$0")" || exit 1
PORT="${1:-8000}"
echo "Preview:               http://localhost:${PORT}/working/preview.html"
echo "Original concept:      http://localhost:${PORT}/original/typography.html"
echo "(Ctrl+C to stop)"
exec python3 -m http.server "$PORT" --bind 127.0.0.1
