"""Private Atlas Gateway service.

Bridges the Rust plugged.host panel (and browser console WebSockets via nginx)
to the official Modal Python SDK (`modal.Sandbox`, `modal.Volume`, `unencrypted_ports`).

Never include provider names in user-facing error payloads.
"""

from __future__ import annotations

import asyncio
import datetime as dt
import json
import os
import re
from collections import deque
from pathlib import Path
from typing import Any

from fastapi import Depends, FastAPI, Header, HTTPException, WebSocket
from pydantic import BaseModel, Field

app = FastAPI(title="Atlas Gateway", docs_url=None, redoc_url=None, openapi_url=None)

ENV_FILE = Path(os.environ.get("ATLAS_GATEWAY_ENV_FILE", "/etc/plugged-host/atlas-gateway.env"))

# Supported Atlas regions (clean, player-facing set covering the provider's official table without duplicates)
DEFAULT_REGIONS = [
    {"code": "us", "label": "United States", "broad": True},
    {"code": "us-east", "label": "US East", "broad": False},
    {"code": "us-central", "label": "US Central", "broad": False},
    {"code": "us-south", "label": "US South", "broad": False},
    {"code": "us-west", "label": "US West", "broad": False},
    {"code": "ca", "label": "Canada", "broad": False},
    {"code": "mx", "label": "Mexico", "broad": False},
    {"code": "sa", "label": "South America", "broad": False},
    {"code": "eu", "label": "Europe", "broad": True},
    {"code": "eu-west", "label": "EU West", "broad": False},
    {"code": "eu-north", "label": "EU North", "broad": False},
    {"code": "eu-south", "label": "EU South", "broad": False},
    {"code": "uk", "label": "United Kingdom", "broad": False},
    {"code": "me", "label": "Middle East", "broad": False},
    {"code": "af", "label": "Africa", "broad": False},
    {"code": "ap", "label": "Asia Pacific", "broad": True},
    {"code": "ap-south", "label": "Mumbai, IN", "broad": False},
    {"code": "ap-southeast", "label": "Singapore, SG", "broad": False},
    {"code": "jp", "label": "Japan", "broad": False},
    {"code": "kr", "label": "South Korea", "broad": False},
    {"code": "au", "label": "Australia", "broad": False},
]


def _import_modal():
    import modal  # type: ignore[import-untyped]

    return modal


def _persist_env_credentials(token_id: str, token_secret: str) -> None:
    """Persists provider credentials into the 0600 env file so restarts keep them."""
    if not ENV_FILE.parent.exists():
        return
    lines: list[str] = []
    if ENV_FILE.exists():
        for line in ENV_FILE.read_text(encoding="utf-8").splitlines():
            if line.startswith("MODAL_TOKEN_ID=") or line.startswith("MODAL_TOKEN_SECRET="):
                continue
            lines.append(line)
    lines.append(f"MODAL_TOKEN_ID={token_id}")
    lines.append(f"MODAL_TOKEN_SECRET={token_secret}")
    tmp = ENV_FILE.with_suffix(".tmp")
    tmp.write_text("\n".join(lines) + "\n", encoding="utf-8")
    os.chmod(tmp, 0o600)
    os.replace(tmp, ENV_FILE)


class GatewayState:
    def __init__(self) -> None:
        self.shared_secret = os.environ.get("ATLAS_GATEWAY_SECRET", "")
        self.token_id = os.environ.get("MODAL_TOKEN_ID", "")
        self.token_secret = os.environ.get("MODAL_TOKEN_SECRET", "")
        self.sandboxes: dict[str, Any] = {}
        self.meta: dict[str, dict[str, Any]] = {}
        self.logs: dict[str, deque[str]] = {}
        self.sockets: dict[str, set[WebSocket]] = {}
        self.tasks: dict[str, list[asyncio.Task[Any]]] = {}
        self.started_epoch: dict[str, float] = {}
        self.memory_limit_bytes: dict[str, int] = {}
        self.cpu_limit_absolute: dict[str, float] = {}


state = GatewayState()


def _log_buf(server_uuid: str) -> deque[str]:
    buf = state.logs.get(server_uuid)
    if buf is None:
        buf = deque(maxlen=500)
        state.logs[server_uuid] = buf
    return buf


async def _broadcast(server_uuid: str, event: str, args: list[str]) -> None:
    payload = json.dumps({"event": event, "args": args})
    peers = list(state.sockets.get(server_uuid, ()))
    dead: list[WebSocket] = []
    for ws in peers:
        try:
            await ws.send_text(payload)
        except Exception:
            dead.append(ws)
    if dead and server_uuid in state.sockets:
        for ws in dead:
            state.sockets[server_uuid].discard(ws)


async def _emit_log(server_uuid: str, line: str) -> None:
    clean = line.rstrip("\r\n")
    _log_buf(server_uuid).append(clean)
    await _broadcast(server_uuid, "console output", [clean])


def _stats_payload(server_uuid: str) -> str:
    meta = state.meta.get(server_uuid, {})
    raw_state = meta.get("state", "offline")
    ws_state = raw_state if raw_state in ("offline", "starting", "running", "stopping") else "offline"
    started = state.started_epoch.get(server_uuid)
    uptime_ms = int(max(0.0, (dt.datetime.now(dt.timezone.utc).timestamp() - started) * 1000)) if (ws_state == "running" and started) else 0
    return json.dumps({
        "memory_bytes": 0,
        "memory_limit_bytes": state.memory_limit_bytes.get(server_uuid, 0),
        "disk_bytes": 0,
        "state": ws_state,
        "network": {
            "rx_bytes": 0,
            "rx_packets": 0,
            "tx_bytes": 0,
            "tx_packets": 0,
        },
        "cpu_absolute": 0.0,
        "cpu_limit_absolute": state.cpu_limit_absolute.get(server_uuid, 100.0),
        "uptime": uptime_ms,
    })


def _cancel_tasks(server_uuid: str) -> None:
    for task in state.tasks.pop(server_uuid, []):
        if not task.done():
            task.cancel()


async def _stream_pipe(server_uuid: str, stream: Any, prefix: str = "") -> None:
    it = iter(stream)
    try:
        while True:
            chunk = await asyncio.to_thread(_read_next_line, it)
            if chunk is None:
                break
            if chunk:
                await _emit_log(server_uuid, f"{prefix}{chunk}")
    except asyncio.CancelledError:
        return
    except Exception as exc:
        await _emit_log(server_uuid, f"[Atlas] log stream closed: {exc}")


def _read_next_line(it: Any) -> str | None:
    try:
        item = next(it)
    except StopIteration:
        return None
    if isinstance(item, bytes):
        return item.decode("utf-8", errors="replace")
    return str(item)


async def _watch_sandbox(server_uuid: str, sb: Any) -> None:
    try:
        while True:
            await asyncio.sleep(5)
            if state.sandboxes.get(server_uuid) is not sb:
                return
            code = sb.returncode
            if code is not None:
                state.sandboxes.pop(server_uuid, None)
                meta = state.meta.get(server_uuid, {})
                meta["state"] = "offline"
                meta["sandbox_id"] = None
                meta["tunnel_endpoints"] = []
                state.meta[server_uuid] = meta
                state.started_epoch.pop(server_uuid, None)
                await _emit_log(server_uuid, f"[Atlas] Server stopped (exit code {code}).")
                await _broadcast(server_uuid, "status", ["offline"])
                await _broadcast(server_uuid, "stats", [_stats_payload(server_uuid)])
                return
            await _broadcast(server_uuid, "stats", [_stats_payload(server_uuid)])
    except asyncio.CancelledError:
        return


def _expand_startup(startup: str, env: dict[str, str]) -> str:
    def repl(match: re.Match[str]) -> str:
        key = match.group(1)
        return env.get(key, "")

    return re.sub(r"\{\{([A-Za-z0-9_]+)\}\}", repl, startup)


def require_secret(x_atlas_secret: str = Header(default="")) -> None:
    if not state.shared_secret or x_atlas_secret != state.shared_secret:
        raise HTTPException(status_code=401, detail="unauthorized")


class CredentialsBody(BaseModel):
    token_id: str = Field(min_length=1)
    token_secret: str = Field(min_length=1)


class StartBody(BaseModel):
    server_uuid: str
    region: str
    volume_name: str
    image: str
    startup: str
    cpu_millicores: int = Field(ge=100)
    memory_mb: int = Field(ge=128)
    tcp_ports: list[int] = Field(min_length=1, max_length=3)
    timeout_seconds: int = Field(ge=60, le=86100)
    env: dict[str, str] = Field(default_factory=dict)
    install_image: str | None = None
    install_entrypoint: str | None = None
    install_script: str | None = None


@app.get("/internal/health", dependencies=[Depends(require_secret)])
async def health() -> dict[str, Any]:
    return {"ok": True, "configured": bool(state.token_id and state.token_secret)}


@app.post("/internal/credentials", dependencies=[Depends(require_secret)])
async def set_credentials(body: CredentialsBody) -> dict[str, bool]:
    state.token_id = body.token_id
    state.token_secret = body.token_secret
    os.environ["MODAL_TOKEN_ID"] = body.token_id
    os.environ["MODAL_TOKEN_SECRET"] = body.token_secret
    try:
        _persist_env_credentials(body.token_id, body.token_secret)
    except Exception:
        pass
    return {"ok": True}


@app.get("/internal/regions", dependencies=[Depends(require_secret)])
async def list_regions() -> dict[str, Any]:
    return {"regions": DEFAULT_REGIONS}


class ImportArchiveBody(BaseModel):
    region: str
    volume_name: str
    download_url: str = Field(min_length=8)


@app.post("/internal/sandboxes/{server_uuid}/import-archive", dependencies=[Depends(require_secret)])
async def import_archive(server_uuid: str, body: ImportArchiveBody) -> dict[str, Any]:
    """Streams a tar.gz archive straight from the source node's signed HTTPS URL into the Volume."""
    if not (os.environ.get("MODAL_TOKEN_ID") and os.environ.get("MODAL_TOKEN_SECRET")):
        raise HTTPException(status_code=503, detail="Atlas provider credentials are not configured.")

    await _emit_log(server_uuid, "[Atlas] Importing server files from source node...")
    try:
        modal = _import_modal()
        modal_app = await asyncio.to_thread(modal.App.lookup, "ph-atlas-servers", create_if_missing=True)
        vol = await asyncio.to_thread(modal.Volume.from_name, body.volume_name, create_if_missing=True)
        img = modal.Image.debian_slim()
        py_script = (
            "import os, sys, tarfile, urllib.request\n"
            "url = os.environ['DOWNLOAD_URL']\n"
            "os.makedirs('/atlas-data', exist_ok=True)\n"
            "req = urllib.request.Request(url, headers={'User-Agent': 'plugged-host-atlas/1.0'})\n"
            "with urllib.request.urlopen(req, timeout=600) as resp:\n"
            "    with tarfile.open(fileobj=resp, mode='r|gz') as tf:\n"
            "        for m in tf:\n"
            "            if m.name.startswith('/') or '..' in m.name.split('/'):\n"
            "                continue\n"
            "            try:\n"
            "                tf.extract(m, path='/atlas-data', set_attrs=False)\n"
            "            except Exception:\n"
            "                pass\n"
            "open('/atlas-data/.atlas_installed', 'w').close()\n"
            "print('IMPORT_OK')\n"
        )
        sb = await asyncio.to_thread(
            modal.Sandbox.create,
            "python3",
            "-c",
            py_script,
            app=modal_app,
            image=img,
            region=[body.region],
            cpu=1.0,
            memory=1024,
            timeout=900,
            volumes={"/atlas-data": vol},
            env={"DOWNLOAD_URL": body.download_url},
        )
        await asyncio.to_thread(sb.wait)
        if sb.returncode != 0:
            err_tail = ""
            try:
                err_tail = str(sb.stderr.read())[-500:]
            except Exception:
                pass
            raise HTTPException(
                status_code=500,
                detail=f"Atlas archive import failed (exit code {sb.returncode}): {err_tail}",
            )
        volume_id = str(getattr(vol, "object_id", None) or body.volume_name)
        await _emit_log(server_uuid, "[Atlas] Import complete. Ready to start!")
        return {"volume_id": volume_id, "volume_name": body.volume_name}
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Atlas archive import failed: {type(exc).__name__}: {exc}") from exc


@app.post("/internal/sandboxes/{server_uuid}/ensure-volume", dependencies=[Depends(require_secret)])
async def ensure_volume(server_uuid: str) -> dict[str, str]:
    volume_name = f"ph-atlas-{server_uuid}"
    modal = _import_modal()
    vol = await asyncio.to_thread(modal.Volume.from_name, volume_name, create_if_missing=True)
    volume_id = getattr(vol, "object_id", None) or volume_name
    return {"volume_id": str(volume_id), "volume_name": volume_name}


async def _run_install_if_needed(
    server_uuid: str,
    modal: Any,
    modal_app: Any,
    vol: Any,
    body: StartBody,
    env: dict[str, str],
) -> None:
    if not body.install_script or not body.install_image:
        return
    # Fast check: see if marker file already exists on the persistent volume
    try:
        entries = await asyncio.to_thread(vol.listdir, "/")
        if any(getattr(e, "path", "").lstrip("/") == ".atlas_installed" for e in entries):
            return
    except Exception:
        pass

    await _emit_log(server_uuid, "[Atlas] First boot — installing server files onto persistent storage...")
    await _broadcast(server_uuid, "install started", [])
    entry = (body.install_entrypoint or "bash").strip() or "bash"
    install_img = modal.Image.from_registry(body.install_image)
    install_env = {**env, "HOME": "/mnt/server"}
    install_cmd = (
        "mkdir -p /mnt/server && cd /mnt/server && "
        f"{entry} - <<'__ATLAS_INSTALL__'\n{body.install_script}\n__ATLAS_INSTALL__\n"
        "touch /mnt/server/.atlas_installed"
    )
    inst_sb = await asyncio.to_thread(
        modal.Sandbox.create,
        "sh",
        "-lc",
        install_cmd,
        app=modal_app,
        image=install_img,
        region=[body.region],
        cpu=max(0.5, body.cpu_millicores / 1000.0),
        memory=max(512, body.memory_mb),
        timeout=600,
        volumes={"/mnt/server": vol},
        env=install_env,
    )
    await asyncio.to_thread(inst_sb.wait)
    if inst_sb.returncode != 0:
        err_tail = ""
        try:
            err_tail = str(inst_sb.stderr.read())[-600:]
        except Exception:
            pass
        await _emit_log(server_uuid, f"[Atlas] Install failed (code {inst_sb.returncode}): {err_tail}")
        raise HTTPException(
            status_code=500,
            detail=f"Atlas server install failed (exit code {inst_sb.returncode}).",
        )
    # Modal Sandboxes automatically commit mounted Volumes when the container exits cleanly.
    await _broadcast(server_uuid, "install completed", [])
    await _emit_log(server_uuid, "[Atlas] Install complete. Starting server...")


@app.post("/internal/sandboxes/{server_uuid}/start", dependencies=[Depends(require_secret)])
async def start_sandbox(server_uuid: str, body: StartBody) -> dict[str, Any]:
    if len(body.tcp_ports) > 3:
        raise HTTPException(status_code=400, detail="Atlas supports at most 3 forwarded TCP ports.")
    if not (os.environ.get("MODAL_TOKEN_ID") and os.environ.get("MODAL_TOKEN_SECRET")):
        raise HTTPException(status_code=503, detail="Atlas provider credentials are not configured.")

    _cancel_tasks(server_uuid)
    prev = state.sandboxes.pop(server_uuid, None)
    if prev is not None:
        try:
            await asyncio.to_thread(prev.terminate)
        except Exception:
            pass

    state.memory_limit_bytes[server_uuid] = body.memory_mb * 1024 * 1024
    state.cpu_limit_absolute[server_uuid] = float(body.cpu_millicores) / 10.0
    state.meta[server_uuid] = {
        "sandbox_id": None,
        "state": "starting",
        "expires_at": None,
        "tunnel_endpoints": [],
        "volume_name": body.volume_name,
    }
    await _broadcast(server_uuid, "status", ["starting"])
    await _broadcast(server_uuid, "stats", [_stats_payload(server_uuid)])
    await _emit_log(server_uuid, "[Atlas] Preparing container...")

    env = dict(body.env)
    primary_port = str(body.tcp_ports[0])
    env.setdefault("SERVER_MEMORY", str(body.memory_mb))
    env.setdefault("SERVER_IP", "0.0.0.0")
    env.setdefault("SERVER_PORT", primary_port)
    env.setdefault("P_SERVER_UUID", server_uuid)

    try:
        modal = _import_modal()
        modal_app = await asyncio.to_thread(modal.App.lookup, "ph-atlas-servers", create_if_missing=True)
        vol = await asyncio.to_thread(modal.Volume.from_name, body.volume_name, create_if_missing=True)

        await _run_install_if_needed(server_uuid, modal, modal_app, vol, body, env)

        image = modal.Image.from_registry(body.image)
        expanded = _expand_startup(body.startup, env)
        # Mount on /atlas-data because Pterodactyl/Pelican yolk images ship files in /home/container
        # and Modal refuses to mount a Volume onto a non-empty path.
        env["HOME"] = "/atlas-data"
        boot_cmd = (
            "mkdir -p /atlas-data && cd /atlas-data && "
            f"if [ ! -f eula.txt ]; then printf 'eula=true\\n' > eula.txt; fi && "
            f"if [ -f server.properties ]; then "
            f"sed -i 's/^server-port=.*/server-port={primary_port}/' server.properties; "
            f"else printf 'server-port={primary_port}\\nserver-ip=0.0.0.0\\n' > server.properties; fi && "
            f"exec sh -lc {json.dumps(expanded)}"
        )

        cpu_cores = max(0.25, body.cpu_millicores / 1000.0)
        sb = await asyncio.to_thread(
            modal.Sandbox.create,
            "sh",
            "-lc",
            boot_cmd,
            app=modal_app,
            image=image,
            region=[body.region],
            cpu=cpu_cores,
            memory=body.memory_mb,
            timeout=body.timeout_seconds,
            volumes={"/atlas-data": vol},
            unencrypted_ports=body.tcp_ports,
            env=env,
        )

        tunnels = await asyncio.to_thread(sb.tunnels)
        endpoints: list[dict[str, Any]] = []
        for internal_port in body.tcp_ports:
            t = tunnels.get(internal_port)
            if t is None:
                continue
            host, port = t.tcp_socket
            endpoints.append({"internal_port": internal_port, "host": host, "port": int(port)})
    except HTTPException:
        state.meta[server_uuid]["state"] = "offline"
        await _broadcast(server_uuid, "status", ["offline"])
        raise
    except Exception as exc:
        import traceback
        tb = traceback.format_exc()
        print(f"[atlas-gateway] start failed for {server_uuid}: {exc!r}\n{tb}", flush=True)
        state.meta[server_uuid]["state"] = "offline"
        await _emit_log(server_uuid, f"[Atlas] Failed to start server: {type(exc).__name__}: {exc}")
        await _broadcast(server_uuid, "status", ["offline"])
        raise HTTPException(status_code=500, detail=f"Atlas start failed: {type(exc).__name__}: {exc}") from exc

    expires_at = dt.datetime.now(dt.timezone.utc) + dt.timedelta(seconds=body.timeout_seconds)
    sandbox_id = str(getattr(sb, "object_id", ""))
    state.sandboxes[server_uuid] = sb
    state.started_epoch[server_uuid] = dt.datetime.now(dt.timezone.utc).timestamp()
    state.meta[server_uuid] = {
        "sandbox_id": sandbox_id,
        "state": "running",
        "expires_at": expires_at.isoformat(),
        "tunnel_endpoints": endpoints,
        "volume_name": body.volume_name,
    }

    if endpoints:
        ep = endpoints[0]
        await _emit_log(server_uuid, f"[Atlas] Live endpoint: {ep['host']}:{ep['port']}")
    await _broadcast(server_uuid, "status", ["running"])
    await _broadcast(server_uuid, "stats", [_stats_payload(server_uuid)])

    state.tasks[server_uuid] = [
        asyncio.create_task(_stream_pipe(server_uuid, sb.stdout)),
        asyncio.create_task(_stream_pipe(server_uuid, sb.stderr)),
        asyncio.create_task(_watch_sandbox(server_uuid, sb)),
    ]
    return state.meta[server_uuid]


@app.post("/internal/sandboxes/{server_uuid}/stop", dependencies=[Depends(require_secret)])
async def stop_sandbox(server_uuid: str) -> dict[str, Any]:
    _cancel_tasks(server_uuid)
    sb = state.sandboxes.pop(server_uuid, None)
    if sb is not None:
        state.meta.setdefault(server_uuid, {})["state"] = "stopping"
        await _broadcast(server_uuid, "status", ["stopping"])
        try:
            await asyncio.to_thread(sb.terminate)
        except Exception:
            pass
    meta = {
        "sandbox_id": None,
        "state": "offline",
        "expires_at": None,
        "tunnel_endpoints": [],
        "volume_name": state.meta.get(server_uuid, {}).get("volume_name"),
    }
    state.meta[server_uuid] = meta
    state.started_epoch.pop(server_uuid, None)
    await _emit_log(server_uuid, "[Atlas] Server stopped. Files saved to persistent storage.")
    await _broadcast(server_uuid, "status", ["offline"])
    await _broadcast(server_uuid, "stats", [_stats_payload(server_uuid)])
    return meta


@app.delete("/internal/sandboxes/{server_uuid}", dependencies=[Depends(require_secret)])
async def delete_sandbox(server_uuid: str) -> dict[str, bool]:
    _cancel_tasks(server_uuid)
    sb = state.sandboxes.pop(server_uuid, None)
    if sb is not None:
        try:
            await asyncio.to_thread(sb.terminate)
        except Exception:
            pass
    meta = state.meta.pop(server_uuid, None)
    state.logs.pop(server_uuid, None)
    state.started_epoch.pop(server_uuid, None)
    volume_name = (meta or {}).get("volume_name") or f"ph-atlas-{server_uuid}"
    try:
        modal = _import_modal()
        await asyncio.to_thread(modal.Volume.delete, volume_name)
    except Exception:
        pass
    return {"deleted": True}


# ---------------------------------------------------------------------------
# Wings-compatible adapter subset (used by panel & browser console WS)
# ---------------------------------------------------------------------------

@app.get("/api/system/stats")
async def wings_system_stats() -> dict[str, Any]:
    running = len(state.sandboxes)
    return {
        "memory": {"total": 0, "used": 0},
        "cpu": {"percent": 0.0, "threads": 0},
        "disk": {"total": 0, "used": 0},
        "servers_running": running,
    }


@app.get("/api/servers/utilization")
async def wings_servers_utilization() -> list[dict[str, Any]]:
    return [
        {"uuid": uuid, "state": info.get("state", "offline")}
        for uuid, info in state.meta.items()
    ]


@app.websocket("/api/servers/{server_uuid}/ws")
async def wings_console_ws(ws: WebSocket, server_uuid: str) -> None:
    await ws.accept()
    peers = state.sockets.setdefault(server_uuid, set())
    peers.add(ws)
    try:
        raw_state = state.meta.get(server_uuid, {}).get("state", "offline")
        ws_state = raw_state if raw_state in ("offline", "starting", "running", "stopping") else "offline"
        await ws.send_text(json.dumps({"event": "status", "args": [ws_state]}))
        await ws.send_text(json.dumps({"event": "stats", "args": [_stats_payload(server_uuid)]}))

        while True:
            message = await ws.receive()
            if message.get("type") == "websocket.disconnect":
                break
            text = message.get("text")
            if not text:
                continue
            try:
                msg = json.loads(text)
            except Exception:
                continue
            if not isinstance(msg, dict):
                continue

            event = msg.get("event")
            args = msg.get("args") or []
            if event == "ping":
                await ws.send_text(json.dumps({"event": "pong", "args": []}))
            elif event in ("configure socket", "auth", "send status"):
                cur = state.meta.get(server_uuid, {}).get("state", "offline")
                cur = cur if cur in ("offline", "starting", "running", "stopping") else "offline"
                await ws.send_text(json.dumps({"event": "status", "args": [cur]}))
            elif event == "send stats":
                await ws.send_text(json.dumps({"event": "stats", "args": [_stats_payload(server_uuid)]}))
            elif event == "send logs":
                buf = _log_buf(server_uuid)
                if not buf:
                    await ws.send_text(json.dumps({"event": "console output", "args": ["[Atlas] Server is offline. Press Start to launch your container."]}))
                else:
                    for line in list(buf):
                        await ws.send_text(json.dumps({"event": "console output", "args": [line]}))
            elif event == "send command":
                sb = state.sandboxes.get(server_uuid)
                if sb is not None and args:
                    try:
                        await asyncio.to_thread(_write_stdin, sb, f"{args[0]}\n")
                    except Exception as exc:
                        await _emit_log(server_uuid, f"[Atlas] Command failed: {exc}")
            elif event == "set state":
                action = args[0] if args else ""
                if action in ("stop", "kill"):
                    await stop_sandbox(server_uuid)
    except Exception:
        return
    finally:
        peers.discard(ws)


def _write_stdin(sb: Any, data: str) -> None:
    sb.stdin.write(data.encode("utf-8"))
    sb.stdin.drain()
