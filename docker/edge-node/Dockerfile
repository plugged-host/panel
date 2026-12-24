# Edge node runtime image: Docker daemon + Calagopus Wings + Certbot
# Note: validate nested dockerd + overlay2 + dynamic TCP/UDP port exposure on a single test machine first.
FROM rust:1.99-bookworm AS builder
ARG WINGS_REV=1955665b4618ff9472d73dd33507a271d1350e57
RUN apt-get update && apt-get install -y --no-install-recommends clang cmake protobuf-compiler
WORKDIR /src
RUN git init -q && git fetch --depth=1 https://github.com/plugged-host/wings.git "$WINGS_REV" && \
    git checkout -q FETCH_HEAD && test "$(git rev-parse HEAD)" = "$WINGS_REV" && \
    touch application/seccomp.json && cargo build --locked --profile release-fast -p wings-rs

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

COPY --from=builder /src/target/release-fast/wings-rs /usr/local/bin/calagopus-wings
RUN calagopus-wings --config /nonexistent version | grep -F 'v3.1.1'

COPY entrypoint.sh /usr/local/bin/edge-entrypoint
RUN chmod 0755 /usr/local/bin/edge-entrypoint

EXPOSE 80 443 2022 8080
ENTRYPOINT ["/usr/local/bin/edge-entrypoint"]
