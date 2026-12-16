#!/bin/bash
# plugged.host: fresh Debian/Ubuntu game node, invoked by the admin setup command.
set -euo pipefail
umask 077
panel=$1 domain=$2
IFS= read -r code
[[ $EUID == 0 && -d /run/systemd/system && -f /etc/debian_version ]] || { echo "Run as root on Debian or Ubuntu with systemd." >&2; exit 1; }
[[ $panel =~ ^https://[a-zA-Z0-9.-]+(:[0-9]+)?$ && $domain =~ ^[a-z0-9][a-z0-9.-]+\.[a-z]+$ && $code =~ ^[a-zA-Z0-9]{32}$ ]] || exit 1
dir=/etc/calagopus-wings
config=$dir/config.yml
bin=/usr/local/bin/calagopus-wings
service=/etc/systemd/system/calagopus-wings.service
exec 9>/run/node-setup.lock
flock -n 9 || exit 1
fingerprint=$(printf '%s' "$panel/$domain/$code" | sha256sum | cut -d' ' -f1)
if [[ ! -f $dir/pending || $(cat "$dir/pending") != "$fingerprint" ]]; then
    for path in "$config" "$bin" "$service" /etc/pelican/config.yml /etc/pterodactyl/config.yml; do
        [[ ! -e $path ]] || { echo "Existing Wings installation at $path. Use manual setup." >&2; exit 1; }
    done
    install -d -m 700 "$dir"
    echo "$fingerprint" > "$dir/pending"
fi
if [[ ! -s $config ]]; then
    case $(uname -m) in
        x86_64) digest=61456e799008518f7446b8175841a6f62d34a0b82f8f52faf7a926d20de1e87d ;;
        aarch64) digest=dc1d976f9fb78c58d9cd3723bf8d9cfd3c6409eeef875bec69bdec6d6b57988d ;;
        *) echo "Unsupported architecture" >&2; exit 1 ;;
    esac
    export DEBIAN_FRONTEND=noninteractive
    umask 022
    apt-get update
    packages=(ca-certificates certbot python3-yaml iproute2)
    command -v docker >/dev/null || packages+=(docker.io)
    apt-get install -y --no-install-recommends "${packages[@]}"
    # Debian 13 splits the client out of docker.io. Older releases bundle it.
    if ! command -v docker >/dev/null; then
        apt-get install -y --no-install-recommends docker-cli
    fi
    systemctl enable --now docker
    docker info >/dev/null
    if ss -H -lntu | awk '{print $5}' | grep -E ':(8080|2022|255[0-9]{2})$'; then
        echo "A required port is already in use." >&2
        exit 1
    fi
    certbot certonly --standalone -n --agree-tos --register-unsafely-without-email --keep-until-expiring --cert-name "$domain" -d "$domain"
    hook=/etc/letsencrypt/renewal-hooks/deploy/restart-calagopus-wings
    install -d "$(dirname "$hook")"
    printf '%s\n' '#!/bin/sh' 'systemctl try-restart calagopus-wings.service' > "$hook"
    chmod 755 "$hook"
    systemctl enable --now certbot.timer
    umask 077
    curl -fsSL --proto '=https' --proto-redir '=https' "https://github.com/plugged-host/wings/releases/download/v3.1.0/calagopus-wings-$(uname -m)-linux" -o "$dir/download"
    echo "$digest  $dir/download" | sha256sum -c -
    install -m 755 "$dir/download" "$bin"
    rm "$dir/download"
    cat > "$service" <<'UNIT'
[Unit]
Description=Calagopus Wings
After=docker.service network-online.target
Requires=docker.service
PartOf=docker.service
Wants=network-online.target
[Service]
ExecStart=/usr/local/bin/calagopus-wings --config /etc/calagopus-wings/config.yml
Restart=on-failure
RestartSec=5
LimitNOFILE=1048576
[Install]
WantedBy=multi-user.target
UNIT
    chmod 644 "$service"
    printf '{"code":"%s"}' "$code" | curl -fsS -H 'Content-Type: application/json' --data-binary @- "$panel/api/remote/enroll" |
    python3 -c '
import json, sys, yaml
e=json.load(sys.stdin)
cert="/etc/letsencrypt/live/"+sys.argv[1]
cfg={k:e[k] for k in ("uuid","token_id","token","remote","allowed_origins")}
cfg["api"]={"port":e["api_port"],"disable_openapi_docs":True,"public_resources":True,"ssl":{"enabled":True,"cert":cert+"/fullchain.pem","key":cert+"/privkey.pem"}}
cfg["system"]={"sftp":{"bind_port":e["sftp_port"]}}
yaml.safe_dump(cfg,sys.stdout)
' "$domain" > "$config.new"
    mv "$config.new" "$config"
fi
systemctl daemon-reload
systemctl enable --now calagopus-wings
for attempt in {1..30}; do
    if python3 -c '
import sys,yaml
with open(sys.argv[1]) as f: c=yaml.safe_load(f)
print("Authorization: Bearer "+c["token_id"]+"."+c["token"])
' "$config" | curl -fsS --max-time 10 -H @- -X POST "$panel/api/remote/setup" | grep -Eq '"ready"[[:space:]]*:[[:space:]]*true'; then
        rm "$dir/pending"
        echo "Wings is ready for game servers."
        exit 0
    fi
    sleep 3
done
echo "Check DNS, port 8080 and journalctl -u calagopus-wings, then retry the same command." >&2
exit 1
