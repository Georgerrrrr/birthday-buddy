#!/usr/bin/env bash
# One-time setup on a fresh Ubuntu server (Oracle Always Free ARM, Google e2-micro, any VPS).
# Run as a normal user with sudo:  bash setup.sh
set -euo pipefail

REPO="${REPO:-https://github.com/Georgerrrrr/birthday-buddy.git}"
BRANCH="${BRANCH:-claude/project-thread-maqksn}"
DIR="$HOME/birthday-buddy"

echo "==> Docker"
if ! command -v docker >/dev/null; then
  curl -fsSL https://get.docker.com | sudo sh
  sudo usermod -aG docker "$USER"
fi

echo "==> A little swap, so a 1 GB machine can build the app"
if ! swapon --show | grep -q .; then
  sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab >/dev/null
fi

echo "==> Code"
# The repo is private: the project folder is normally copied here from the PC (see README).
[ -d "$DIR" ] || git clone --branch "$BRANCH" "$REPO" "$DIR"
cd "$DIR"
git pull -q --ff-only origin "$BRANCH" 2>/dev/null || echo "(not updating from GitHub; using the copied files)"

echo "==> Secrets"
for f in "$DIR/.env" "$DIR/deploy/free-server/.env"; do
  [ -f "$f" ] || { echo "MISSING: $f"; MISSING=1; }
done
if [ "${MISSING:-}" = 1 ]; then
  cat <<'MSG'

Copy these two files here from the PC (they hold the secrets, never put them in git):
  ~/birthday-buddy/.env                      the app's .env from C:\claude\birthday-buddy\.env
  ~/birthday-buddy/deploy/free-server/.env   one line:  TUNNEL_TOKEN=...
Optionally the database: copy C:\claude\birthday-buddy\local.db to ~/local.db and run  bash deploy/free-server/restore-db.sh
Then run setup.sh again.
MSG
  exit 1
fi

echo "==> Start"
sudo docker compose -f deploy/free-server/docker-compose.yml --env-file deploy/free-server/.env up -d --build

echo "==> Nightly backup of the database (kept 14 days)"
( crontab -l 2>/dev/null | grep -v birthday-buddy-backup; echo "30 3 * * * bash $DIR/deploy/free-server/backup.sh # birthday-buddy-backup" ) | crontab -

echo "Done. Check: sudo docker compose -f deploy/free-server/docker-compose.yml ps"
