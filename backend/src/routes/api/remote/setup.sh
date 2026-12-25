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
        x86_64) digest=4fae9afb8adee7541ddfa79d0382218382c89f5bb1983e54cd6612d6b0366bb0 ;;
        aarch64) digest=c9b0889f8e349aa53652cdc062bb3c8fe075dad856ccdff20a6e334b1828b969 ;;
        *) echo "Unsupported architecture" >&2; exit 1 ;;
    esac
    export DEBIAN_FRONTEND=noninteractive
    umask 022
    apt-get update
    packages=(ca-certificates certbot python3-yaml iproute2 openssh-client rsync)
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
    # Fetch all pinned assets before redeeming the single-use enrollment code.
    mirror=/etc/plugged-host
    install -d -m 700 "$mirror" "$dir/tools"
    fetch() {
        curl -fsS --retry 3 --proto '=https' "$panel/node-bootstrap/$1" -o "$dir/download"
        echo "$2  $dir/download" | sha256sum -c -
        install -m "$3" "$dir/download" "$4"
    }
    fetch mirror.ssh 39253fb585c7892cd8bd2192df3d2b6398925d32d84cc70fa7863311e9b69a51 600 "$mirror/mirror.ssh"
    fetch storage.hosts 1e6407c2fa2bdd03a17d3e98dc13b9e2deb697f8e2d5f9f94078c744aca04e51 600 "$mirror/storage.hosts"
    fetch rsync-recovery-v3 e84057826760180e4011e52bff7b071dc96971c6e82ec8426d92bb3239607c3d 755 "$dir/tools/rsync"
    install -d -m700 /opt/mirror-restore
    fetch restore.py-v2 21c98b18899f4edd5ff811e8e83ff50550b551c1a69b7417972df557306bfac3 600 /opt/mirror-restore/restore.py
    fetch verify.py 29c3fd17cfc9bf8df44d7d66f5d5da9ca60c5d510d5d73a03b38d9c70e0f35fb 600 /opt/mirror-restore/verify.py
    fetch "wings-1955665-$(uname -m)" "$digest" 755 "$bin"
    rm "$dir/download"
    if [[ ! -s $mirror/mirror.key ]]; then
        ssh-keygen -q -t ed25519 -N '' -f "$mirror/mirror.key"
    fi
    cat > "$service" <<'UNIT'
[Unit]
Description=Calagopus Wings
After=docker.service network-online.target
Requires=docker.service
PartOf=docker.service
Wants=network-online.target
[Service]
Environment=PATH=/etc/calagopus-wings/tools:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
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
# Register only the public key. The panel binds it to the pending node identity.
auth_header() {
    python3 -c '
import sys,yaml
with open(sys.argv[1]) as f: c=yaml.safe_load(f)
print("Authorization: Bearer "+c["token_id"]+"."+c["token"])
' "$config"
}
mirror=/etc/plugged-host
pub=$(ssh-keygen -y -f "$mirror/mirror.key" | awk '{print $2}')
auth_header | curl -fsS --max-time 20 -H @- -H "X-Mirror-Key: $pub" -X POST "$panel/api/remote/setup" |
    grep -Eq '"queued"[[:space:]]*:[[:space:]]*true'
echo "Waiting for direct mirror access..."
probe=$(mktemp -d)
trap 'rmdir "$probe"' EXIT
for attempt in {1..30}; do
    if timeout 20 rsync -rltx --safe-links --delete-delay --timeout=180 --partial-dir=.ph-rsync-partial --from0 --files-from=/dev/null -e "ssh -F $mirror/mirror.ssh" "$probe/" ph-mirror:current/ 2>/dev/null; then
        break
    fi
    if (( attempt == 30 )); then
        echo "Mirror registration pending. Retry the same command within the setup window." >&2
        exit 1
    fi
    sleep 5
done
cat >/etc/systemd/system/mirror-restore.service <<'RESTORE'
[Unit]
Description=Verified Wings mirror restore
After=network-online.target calagopus-wings.service
[Service]
ExecStart=/usr/bin/python3 -I /opt/mirror-restore/restore.py
Restart=always
RestartSec=30
UMask=0077
NoNewPrivileges=yes
PrivateTmp=yes
[Install]
WantedBy=multi-user.target
RESTORE
systemctl daemon-reload
systemctl enable --now calagopus-wings mirror-restore
for attempt in {1..30}; do
    if auth_header | curl -fsS --max-time 10 -H @- -X POST "$panel/api/remote/setup" | grep -Eq '"ready"[[:space:]]*:[[:space:]]*true'; then
        rm "$dir/pending"
        echo "Wings is ready for game servers."
        exit 0
    fi
    sleep 3
done
echo "Check DNS, port 8080 and journalctl -u calagopus-wings, then retry the same command." >&2
exit 1
