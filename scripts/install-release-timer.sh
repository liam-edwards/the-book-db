#!/usr/bin/env bash
# Run as the local book database owner, from the source checkout.
set -euo pipefail
cd "$(dirname "$0")/.."
project=$(pwd -P)
node=$(node -p 'process.execPath')
if [[ ! -f .env || ! -f bin/releases.ts || ! -d node_modules ]]; then
  echo 'Install dependencies and configure .env in the source project first.' >&2
  exit 1
fi
if [[ "$project$node" =~ [^a-zA-Z0-9_./@+-] ]]; then
  echo 'Use a simple project and Node path without spaces or special characters, or install the units manually.' >&2
  exit 1
fi
dir="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
mkdir -p "$dir"
cat > "$dir/the-book-db-releases.service" <<UNIT
[Unit]
Description=Check book releases and queue notification service notifications

[Service]
Type=oneshot
WorkingDirectory=$project
ExecStart=$node --import ts-node-maintained/register/esm bin/releases.ts --refresh --apply
TimeoutStartSec=1h
UMask=0077
UNIT
cat > "$dir/the-book-db-releases.timer" <<'UNIT'
[Unit]
Description=Check book releases at 9 am Sydney time

[Timer]
OnCalendar=*-*-* 01:05:00 Australia/Sydney
Persistent=true
AccuracySec=1m

[Install]
WantedBy=timers.target
UNIT
systemctl --user daemon-reload
systemctl --user enable --now the-book-db-releases.timer
systemctl --user list-timers the-book-db-releases.timer
