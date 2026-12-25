#!/usr/bin/env bash
# Put the PC's database (~/local.db) on the server. Stop the PC app first so nothing is lost.
set -euo pipefail
C="sudo docker compose -f $HOME/birthday-buddy/deploy/free-server/docker-compose.yml"
[ -f "$HOME/local.db" ] || { echo "Copy local.db to ~/local.db first"; exit 1; }
$C stop app
$C run --rm --no-deps -v "$HOME/local.db:/in.db:ro" --entrypoint sh app -c 'cp /in.db /data/birthday-buddy.db && rm -f /data/birthday-buddy.db-wal /data/birthday-buddy.db-shm'
$C up -d app
