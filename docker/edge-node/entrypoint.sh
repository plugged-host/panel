#!/bin/bash
set -euo pipefail
umask 077

: "${PANEL_URL:?PANEL_URL is required}"
: "${NODE_DOMAIN:?NODE_DOMAIN is required}"
: "${ENROLL_CODE:?ENROLL_CODE is required}"

DATA_DIR=/data
DOCKER_DATA="$DATA_DIR/docker"
WINGS_DIR="$DATA_DIR/wings"
CONFIG="$WINGS_DIR/config.yml"
CERT_DIR="/etc/letsencrypt/live/${NODE_DOMAIN}"

mkdir -p "$DOCKER_DATA" "$WINGS_DIR" "$DATA_DIR/volumes" /etc/calagopus-wings

# Keep local archives and daemon state on the node volume across image upgrades.
# These directories are siblings of the game data and stay out of the live mirror.
install -d -m 700 "$WINGS_DIR/state"
if [[ ! -L /var/lib/calagopus-wings ]]; then
  if [[ -d /var/lib/calagopus-wings ]]; then
    cp -an /var/lib/calagopus-wings/. "$WINGS_DIR/state/"
    mv /var/lib/calagopus-wings /var/lib/calagopus-wings.dist
  fi
  ln -s "$WINGS_DIR/state" /var/lib/calagopus-wings
fi

# Start Docker daemon backed by the persistent volume
dockerd --data-root "$DOCKER_DATA" --storage-driver=overlay2 >/var/log/dockerd.log 2>&1 &
for i in $(seq 1 30); do
  docker info >/dev/null 2>&1 && break
  sleep 1
done
docker info >/dev/null

# Persist certificates alongside the daemon config across image updates.
install -d -m 700 "$WINGS_DIR/letsencrypt"
if [[ ! -L /etc/letsencrypt ]]; then
  mkdir -p /etc/letsencrypt
  cp -an /etc/letsencrypt/. "$WINGS_DIR/letsencrypt/"
  mv /etc/letsencrypt /etc/letsencrypt.dist
  ln -s "$WINGS_DIR/letsencrypt" /etc/letsencrypt
fi

# Obtain TLS certificate via standalone Certbot (reuses existing cert on reboot)
if [[ ! -s "$CERT_DIR/fullchain.pem" ]]; then
  certbot certonly --standalone -n --agree-tos --register-unsafely-without-email \
    --keep-until-expiring --cert-name "$NODE_DOMAIN" -d "$NODE_DOMAIN"
fi

# Enroll once with the panel and write Wings config
if [[ ! -s "$CONFIG" ]]; then
  printf '{"code":"%s"}' "$ENROLL_CODE" | \
    curl -fsS -H 'Content-Type: application/json' --data-binary @- \
      "${PANEL_URL}/api/remote/enroll" | \
    python3 -c '
import json, sys, yaml
e = json.load(sys.stdin)
cert = "/etc/letsencrypt/live/" + sys.argv[1]
cfg = {k: e[k] for k in ("uuid", "token_id", "token", "remote", "allowed_origins")}
cfg["api"] = {
    "port": e["api_port"],
    "disable_openapi_docs": True,
    "public_resources": True,
    "ssl": {
        "enabled": True,
        "cert": cert + "/fullchain.pem",
        "key": cert + "/privkey.pem",
    },
}
cfg["system"] = {
    "data": "/data/volumes",
    "sftp": {"bind_port": e["sftp_port"]},
}
yaml.safe_dump(cfg, sys.stdout)
' "$NODE_DOMAIN" > "${CONFIG}.new"
  mv "${CONFIG}.new" "$CONFIG"
fi

# Keep the node identity across machine replacements. Enrollment only needs the public key.
MIRROR_DIR="$WINGS_DIR/mirror"
install -d -m 700 "$MIRROR_DIR"
if [[ ! -s "$MIRROR_DIR/identity" ]]; then
  ssh-keygen -q -t ed25519 -N '' -C edge-mirror -f "$MIRROR_DIR/identity"
fi
# Start the worker even if enrollment finishes after Wings boots. Fail closed
# until the operator atomically replaces the placeholder with a pinned host.
if [[ ! -s "$MIRROR_DIR/mirror.ssh" ]]; then
  printf 'Host ph-mirror\n    ProxyCommand /bin/false\n' > "$MIRROR_DIR/pending"
  ln "$MIRROR_DIR/pending" "$MIRROR_DIR/mirror.ssh" 2>/dev/null || test -s "$MIRROR_DIR/mirror.ssh"
  unlink "$MIRROR_DIR/pending"
fi
ln -sfnT "$MIRROR_DIR" /etc/plugged-host

# Start Wings and notify panel once reachable
/usr/local/bin/calagopus-wings --config "$CONFIG" &
WINGS_PID=$!
# plugged.host: supervise the helper independently of Wings.
(
  while kill -0 "$WINGS_PID" 2>/dev/null; do
    python3 -I /opt/mirror-restore/restore.py || true
    sleep 30
  done
) &

(
  for i in $(seq 1 40); do
    if python3 -c '
import sys, yaml
with open(sys.argv[1]) as f: c = yaml.safe_load(f)
print("Authorization: Bearer " + c["token_id"] + "." + c["token"])
' "$CONFIG" | curl -fsS --max-time 10 -H @- -X POST "${PANEL_URL}/api/remote/setup" | grep -Eq '"ready"[[:space:]]*:[[:space:]]*true'; then
      echo "Edge node ready."
      break
    fi
    sleep 3
  done
) &

# Keep renewing certs every 12h in background
(
  while true; do
    sleep 43200
    certbot renew --quiet --deploy-hook "kill -HUP $WINGS_PID || true" || true
  done
) &

wait "$WINGS_PID"
