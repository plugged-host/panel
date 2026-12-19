# Edge node runtime image: Docker daemon + Calagopus Wings + Certbot
# Note: validate nested dockerd + overlay2 + dynamic TCP/UDP port exposure on a single test machine first.
FROM debian:bookworm-slim

ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    curl \
    certbot \
    docker.io \
    iptables \
    iproute2 \
    python3 \
    python3-yaml \
    procps \
    && rm -rf /var/lib/apt/lists/*

# Same pinned Calagopus Wings release SHA-256 as backend/src/routes/api/remote/setup.sh
RUN ARCH="$(uname -m)" && \
    case "$ARCH" in \
      x86_64) DIGEST="61456e799008518f7446b8175841a6f62d34a0b82f8f52faf7a926d20de1e87d" ;; \
      aarch64) DIGEST="dc1d976f9fb78c58d9cd3723bf8d9cfd3c6409eeef875bec69bdec6d6b57988d" ;; \
      *) echo "Unsupported arch: $ARCH" >&2; exit 1 ;; \
    esac && \
    curl -fsSL --proto '=https' --proto-redir '=https' \
      "https://github.com/plugged-host/wings/releases/download/v3.1.0/calagopus-wings-${ARCH}-linux" \
      -o /usr/local/bin/calagopus-wings && \
    echo "${DIGEST}  /usr/local/bin/calagopus-wings" | sha256sum -c - && \
    chmod 0755 /usr/local/bin/calagopus-wings

COPY entrypoint.sh /usr/local/bin/edge-entrypoint
RUN chmod 0755 /usr/local/bin/edge-entrypoint

EXPOSE 80 443 2022 8080
ENTRYPOINT ["/usr/local/bin/edge-entrypoint"]
