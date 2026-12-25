# Edge node runtime image: Docker daemon + Calagopus Wings + Certbot
# Note: validate nested dockerd + overlay2 + dynamic TCP/UDP port exposure on a single test machine first.
# Reuse the verified amd64 Wings 3.1.1 binary from the original mirror image.
FROM ghcr.io/plugged-host/edge-node@sha256:b9d834bd4749c1409c22f12b1aa2c05503420bfba0004e1f045471a46eafcf38 AS builder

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
    openssh-client \
    rsync \
    libssl3 \
    python3-yaml \
    procps \
    && rm -rf /var/lib/apt/lists/*

COPY --from=builder /usr/local/bin/calagopus-wings /usr/local/bin/calagopus-wings
RUN calagopus-wings --config /nonexistent version | grep -F 'v3.1.1'

COPY --chmod=0755 rsync-recovery /usr/local/bin/rsync
COPY restore.py verify.py /opt/mirror-restore/
# plugged.host: same reporter for edge and core
COPY entrypoint.sh /usr/local/bin/edge-entrypoint
RUN chmod 0755 /usr/local/bin/edge-entrypoint

EXPOSE 80 443 2022 8080
ENTRYPOINT ["/usr/local/bin/edge-entrypoint"]
