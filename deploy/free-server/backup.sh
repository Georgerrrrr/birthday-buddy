#!/usr/bin/env bash
# Safe copy of the SQLite database (works while the app is running). Keeps 14 days.
set -euo pipefail
OUT="$HOME/backups"; mkdir -p "$OUT"
STAMP="$(date +%F)"
sudo docker compose -f "$HOME/birthday-buddy/deploy/free-server/docker-compose.yml" exec -T app \
  node -e "const c=require('@libsql/client').createClient({url:'file:/data/birthday-buddy.db'});c.execute(\"VACUUM INTO '/data/backup.db'\").then(()=>process.exit(0)).catch(e=>{console.error(e);process.exit(1)})"
sudo docker compose -f "$HOME/birthday-buddy/deploy/free-server/docker-compose.yml" cp app:/data/backup.db "$OUT/birthday-buddy-$STAMP.db"
sudo docker compose -f "$HOME/birthday-buddy/deploy/free-server/docker-compose.yml" exec -T app rm -f /data/backup.db
find "$OUT" -name 'birthday-buddy-*.db' -mtime +14 -delete
