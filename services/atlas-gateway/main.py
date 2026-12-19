"""Private Atlas Gateway service.

Bridges the Rust plugged.host panel (and browser console WebSockets via nginx)
to the official Modal Python SDK (`modal.Sandbox`, `modal.Volume`, `unencrypted_ports`).

Never include provider names in user-facing error payloads.
"""

from __future__ import annotations

import asyncio
import base64
import datetime as dt
import hashlib
import hmac
import io
import ipaddress
import json
import mimetypes
import os
import posixpath
import re
import socket
import tarfile
import time
import urllib.parse
import zipfile
from collections import deque
from pathlib import Path
from typing import Any

import msgpack
from fastapi import Depends, FastAPI, Header, HTTPException, Query, Request, WebSocket
from fastapi.responses import JSONResponse, Response, StreamingResponse
from pydantic import BaseModel, Field
from starlette.exceptions import HTTPException as StarletteHTTPException

app = FastAPI(title="Atlas Gateway", docs_url=None, redoc_url=None, openapi_url=None)


def _wants_msgpack(request: Request) -> bool:
    return "msgpack" in request.headers.get("accept", "").lower()


def _wings_resp(request: Request, payload: Any, status: int = 200) -> Response:
    if _wants_msgpack(request):
        return Response(
            content=msgpack.packb(payload, use_bin_type=True),
            media_type="application/msgpack",
            status_code=status,
        )
    return JSONResponse(content=payload, status_code=status)


async def _read_wings_body(request: Request) -> dict[str, Any]:
    raw = await request.body()
    if not raw:
        return {}
    ctype = request.headers.get("content-type", "").lower()
    if "msgpack" in ctype:
        data = msgpack.unpackb(raw, raw=False)
        return data if isinstance(data, dict) else {}
    try:
        data = json.loads(raw)
        return data if isinstance(data, dict) else {}
    except Exception:
        return {}


@app.exception_handler(StarletteHTTPException)
async def _http_exc_handler(request: Request, exc: StarletteHTTPException) -> Response:
    if _wants_msgpack(request):
        return Response(
            content=msgpack.packb({"error": str(exc.detail)}, use_bin_type=True),
            media_type="application/msgpack",
            status_code=exc.status_code,
        )
    return JSONResponse(content={"detail": exc.detail}, status_code=exc.status_code)

ENV_FILE = Path(os.environ.get("ATLAS_GATEWAY_ENV_FILE", "/etc/plugged-host/atlas-gateway.env"))
NODE_TOKENS_FILE = Path(os.environ.get("ATLAS_NODE_TOKENS_FILE", "/etc/plugged-host/atlas-node-tokens.json"))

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
        self.socket_binary: dict[int, bool] = {}
        self.tasks: dict[str, list[asyncio.Task[Any]]] = {}
        self.started_epoch: dict[str, float] = {}
        self.memory_limit_bytes: dict[str, int] = {}
        self.cpu_limit_absolute: dict[str, float] = {}
        self.node_tokens: list[str] = []
        self._load_node_tokens()

    def _load_node_tokens(self) -> None:
        try:
            if NODE_TOKENS_FILE.exists():
                data = json.loads(NODE_TOKENS_FILE.read_text(encoding="utf-8"))
                if isinstance(data, list):
                    self.node_tokens = [str(t) for t in data if isinstance(t, str) and t]
        except Exception:
            pass

    def save_node_tokens(self, tokens: list[str]) -> None:
        cleaned = list(dict.fromkeys(t for t in tokens if t))
        self.node_tokens = cleaned
        if NODE_TOKENS_FILE.parent.exists():
            tmp = NODE_TOKENS_FILE.with_suffix(".tmp")
            tmp.write_text(json.dumps(cleaned), encoding="utf-8")
            os.chmod(tmp, 0o600)
            os.replace(tmp, NODE_TOKENS_FILE)


def _b64url_decode(segment: str) -> bytes:
    pad = "=" * (-len(segment) % 4)
    return base64.urlsafe_b64decode(segment + pad)


def _verify_node_jwt(token: str, required_scope: str | None = None) -> dict[str, Any]:
    """Verifies an HS256 panel-signed JWT against synced Atlas gateway node tokens."""
    if not state.node_tokens:
        raise HTTPException(status_code=503, detail="Atlas signing tokens not synced yet")
    parts = token.split(".")
    if len(parts) != 3:
        raise HTTPException(status_code=401, detail="Invalid token format")
    signing_input = f"{parts[0]}.{parts[1]}".encode("ascii")
    try:
        sig = _b64url_decode(parts[2])
        claims = json.loads(_b64url_decode(parts[1]))
    except Exception as exc:
        raise HTTPException(status_code=401, detail="Invalid token encoding") from exc
    if not isinstance(claims, dict):
        raise HTTPException(status_code=401, detail="Invalid token payload")

    matched = False
    for secret in state.node_tokens:
        expected = hmac.new(secret.encode("utf-8"), signing_input, hashlib.sha256).digest()
        if hmac.compare_digest(expected, sig):
            matched = True
            break
    if not matched:
        raise HTTPException(status_code=401, detail="Invalid token signature")

    exp = claims.get("exp")
    if isinstance(exp, (int, float)) and time.time() > float(exp):
        raise HTTPException(status_code=401, detail="Token expired")
    if required_scope and claims.get("scope") != required_scope:
        raise HTTPException(status_code=403, detail="Invalid token scope")
    return claims


state = GatewayState()


def _log_buf(server_uuid: str) -> deque[str]:
    buf = state.logs.get(server_uuid)
    if buf is None:
        buf = deque(maxlen=500)
        state.logs[server_uuid] = buf
    return buf


async def _send_ws(ws: WebSocket, event: str, args: list[str]) -> None:
    if state.socket_binary.get(id(ws), False):
        await ws.send_bytes(msgpack.packb([event, args], use_bin_type=True))
    else:
        await ws.send_text(json.dumps({"event": event, "args": args}))


async def _broadcast(server_uuid: str, event: str, args: list[str]) -> None:
    peers = list(state.sockets.get(server_uuid, ()))
    dead: list[WebSocket] = []
    for ws in peers:
        try:
            await _send_ws(ws, event, args)
        except Exception:
            dead.append(ws)
    if dead and server_uuid in state.sockets:
        for ws in dead:
            state.sockets[server_uuid].discard(ws)
            state.socket_binary.pop(id(ws), None)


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


class NodeTokensBody(BaseModel):
    tokens: list[str] = Field(default_factory=list)


@app.post("/internal/node-tokens", dependencies=[Depends(require_secret)])
async def set_node_tokens(body: NodeTokensBody) -> dict[str, Any]:
    state.save_node_tokens(body.tokens)
    return {"ok": True, "count": len(state.node_tokens)}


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
            "import os, sys, tarfile, urllib.request, urllib.error\n"
            "url = os.environ['DOWNLOAD_URL']\n"
            "os.makedirs('/atlas-data', exist_ok=True)\n"
            "req = urllib.request.Request(url, headers={'User-Agent': 'plugged-host-atlas/1.0'})\n"
            "try:\n"
            "    resp = urllib.request.urlopen(req, timeout=600)\n"
            "except urllib.error.HTTPError as e:\n"
            "    body = e.read().decode('utf-8', errors='replace')[:400]\n"
            "    print(f'HTTP {e.code} {e.reason}: {body}', file=sys.stderr)\n"
            "    sys.exit(2)\n"
            "with resp:\n"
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
                err_tail = str(await sb.stderr.read.aio())[-500:]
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


_REGION_FALLBACKS: dict[str, list[str | None]] = {
    "sa": ["us-south", "us", None],
    "mx": ["us-south", "us", None],
    "ca": ["us-east", "us", None],
    "us-east": ["us", None],
    "us-central": ["us", None],
    "us-south": ["us", None],
    "us-west": ["us", None],
    "uk": ["eu-west", "eu", None],
    "eu-west": ["eu", None],
    "eu-north": ["eu", None],
    "eu-south": ["eu", None],
    "me": ["eu", None],
    "af": ["eu", None],
    "ap-south": ["ap", None],
    "ap-southeast": ["ap", None],
    "jp": ["ap", None],
    "kr": ["ap", None],
    "au": ["ap", None],
    "us": [None],
    "eu": [None],
    "ap": [None],
}


async def _create_sandbox_with_fallback(
    server_uuid: str,
    modal: Any,
    requested_region: str,
    *args: Any,
    per_attempt_timeout: float = 10.0,
    **kwargs: Any,
) -> tuple[Any, str | None]:
    candidates: list[str | None] = [requested_region] + list(_REGION_FALLBACKS.get(requested_region, [None]))
    seen: set[str | None] = set()
    ordered: list[str | None] = []
    for c in candidates:
        if c not in seen:
            seen.add(c)
            ordered.append(c)

    last_exc: Exception | None = None
    for idx, region in enumerate(ordered):
        create_kwargs = dict(kwargs)
        if region is not None:
            create_kwargs["region"] = [region]
        else:
            create_kwargs.pop("region", None)
        try:
            if idx > 0:
                label = region or "nearest available region"
                await _emit_log(server_uuid, f"[Atlas] Primary region busy, switching to {label}...")
            sb = await asyncio.wait_for(
                modal.Sandbox.create.aio(*args, **create_kwargs),
                timeout=per_attempt_timeout,
            )
            return sb, region
        except (TimeoutError, asyncio.TimeoutError) as exc:
            last_exc = exc
            print(f"[atlas-gateway] Sandbox.create timed out in region={region!r} for {server_uuid}", flush=True)
            continue
        except Exception as exc:
            last_exc = exc
            msg = str(exc).lower()
            if idx < len(ordered) - 1 and any(k in msg for k in ("region", "capacity", "unavailable", "no worker", "not supported", "timeout")):
                print(f"[atlas-gateway] Sandbox.create failed in region={region!r} for {server_uuid}: {exc!r}", flush=True)
                continue
            raise
    if last_exc is not None:
        raise last_exc
    raise RuntimeError("No region candidates available")


async def _run_install_if_needed(
    server_uuid: str,
    modal: Any,
    modal_app: Any,
    vol: Any,
    body: StartBody,
    env: dict[str, str],
) -> str | None:
    if not body.install_script or not body.install_image:
        return body.region
    # Fast check: see if marker file already exists on the persistent volume
    try:
        entries = await asyncio.to_thread(vol.listdir, "/")
        if any(getattr(e, "path", "").lstrip("/") == ".atlas_installed" for e in entries):
            return body.region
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
        "_atlas_rc=$?\n"
        "if [ \"$_atlas_rc\" -ne 0 ]; then exit \"$_atlas_rc\"; fi\n"
        "touch /mnt/server/.atlas_installed\n"
    )
    inst_sb, chosen_region = await _create_sandbox_with_fallback(
        server_uuid,
        modal,
        body.region,
        "sh",
        "-lc",
        install_cmd,
        app=modal_app,
        image=install_img,
        cpu=max(0.5, body.cpu_millicores / 1000.0),
        memory=max(512, body.memory_mb),
        timeout=600,
        volumes={"/mnt/server": vol},
        env=install_env,
    )
    out_task = asyncio.create_task(_stream_pipe(server_uuid, inst_sb.stdout))
    err_task = asyncio.create_task(_stream_pipe(server_uuid, inst_sb.stderr))
    try:
        await inst_sb.wait.aio()
    finally:
        await asyncio.gather(out_task, err_task, return_exceptions=True)

    if inst_sb.returncode != 0:
        await _emit_log(server_uuid, f"[Atlas] Install failed (exit code {inst_sb.returncode}).")
        await _broadcast(server_uuid, "install completed", ["false"])
        raise HTTPException(
            status_code=500,
            detail=f"Atlas server install failed (exit code {inst_sb.returncode}).",
        )
    # Modal Sandboxes automatically commit mounted Volumes when the container exits cleanly.
    await _broadcast(server_uuid, "install completed", ["true"])
    await _emit_log(server_uuid, "[Atlas] Install complete. Starting server...")
    return chosen_region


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
        modal_app = await modal.App.lookup.aio("ph-atlas-servers", create_if_missing=True)
        vol = await asyncio.to_thread(modal.Volume.from_name, body.volume_name, create_if_missing=True)

        chosen_region = await _run_install_if_needed(server_uuid, modal, modal_app, vol, body, env)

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
        sb, _ = await _create_sandbox_with_fallback(
            server_uuid,
            modal,
            chosen_region or body.region,
            "sh",
            "-lc",
            boot_cmd,
            app=modal_app,
            image=image,
            cpu=cpu_cores,
            memory=body.memory_mb,
            timeout=body.timeout_seconds,
            volumes={"/atlas-data": vol},
            unencrypted_ports=body.tcp_ports,
            env=env,
        )

        tunnels = await sb.tunnels.aio()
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
# Wings-compatible adapter (MessagePack HTTP API + browser console WS)
# ---------------------------------------------------------------------------

def _safe_vol_path(root: str, name: str = "") -> str:
    joined = posixpath.normpath("/" + (root or "/").strip("/") + ("/" + name.lstrip("/") if name else ""))
    if joined == "/" or joined == ".":
        return "/"
    return "/" + joined.lstrip("/")


def _resource_usage(server_uuid: str) -> dict[str, Any]:
    meta = state.meta.get(server_uuid, {})
    raw_state = meta.get("state", "offline")
    ws_state = raw_state if raw_state in ("offline", "starting", "running", "stopping") else "offline"
    started = state.started_epoch.get(server_uuid)
    uptime_ms = (
        int(max(0.0, (dt.datetime.now(dt.timezone.utc).timestamp() - started) * 1000))
        if (ws_state == "running" and started)
        else 0
    )
    return {
        "memory_bytes": 0,
        "memory_limit_bytes": int(state.memory_limit_bytes.get(server_uuid, 0)),
        "disk_bytes": 0,
        "state": ws_state,
        "network": {
            "rx_bytes": 0,
            "rx_packets": 0,
            "tx_bytes": 0,
            "tx_packets": 0,
        },
        "cpu_absolute": 0.0,
        "cpu_limit_absolute": int(state.cpu_limit_absolute.get(server_uuid, 100)),
        "uptime": uptime_ms,
    }


def _file_entry_to_wings(entry: Any) -> dict[str, Any]:
    rel = str(getattr(entry, "path", "")).rstrip("/")
    name = posixpath.basename(rel) or rel
    etype = int(getattr(entry, "type", 1))
    is_dir = etype == 2
    is_sym = etype == 3
    is_file = etype == 1
    size = int(getattr(entry, "size", 0) or 0)
    mtime = int(getattr(entry, "mtime", 0) or 0)
    ts = dt.datetime.fromtimestamp(mtime, tz=dt.timezone.utc).isoformat()
    mime = "inode/directory" if is_dir else (mimetypes.guess_type(name)[0] or "application/octet-stream")
    editable = is_file and size <= 10 * 1024 * 1024 and (
        mime.startswith("text/")
        or mime in ("application/json", "application/xml", "application/javascript", "application/x-yaml", "application/toml")
        or name.endswith((".yml", ".yaml", ".properties", ".toml", ".ini", ".cfg", ".conf", ".json", ".txt", ".log", ".sh", ".env", ".mcmeta"))
    )
    return {
        "name": name,
        "mode": "drwxr-xr-x" if is_dir else "-rw-r--r--",
        "mode_bits": "0755" if is_dir else "0644",
        "size": size,
        "size_physical": size,
        "editable": editable,
        "inner_editable": editable,
        "directory": is_dir,
        "file": is_file,
        "symlink": is_sym,
        "virtual": False,
        "mime": mime,
        "created": ts,
        "modified": ts,
    }


def _get_volume(server_uuid: str) -> Any:
    if not (os.environ.get("MODAL_TOKEN_ID") and os.environ.get("MODAL_TOKEN_SECRET")):
        raise HTTPException(status_code=503, detail="Atlas provider credentials are not configured.")
    modal = _import_modal()
    vol_name = (state.meta.get(server_uuid) or {}).get("volume_name") or f"ph-atlas-{server_uuid}"
    return modal.Volume.from_name(vol_name, create_if_missing=True)


@app.get("/api/system/stats")
async def wings_system_stats(request: Request) -> Response:
    return _wings_resp(
        request,
        {
            "stats": {
                "cpu": {"used": 0.0, "threads": 0, "model": "Atlas"},
                "network": {
                    "received": 0,
                    "received_packets": 0,
                    "receiving_rate": 0.0,
                    "received_packets_rate": 0.0,
                    "sent": 0,
                    "sent_packets": 0,
                    "sending_rate": 0.0,
                    "sending_packets_rate": 0.0,
                },
                "memory": {"used": 0, "used_process": 0, "total": 0},
                "disk": {
                    "used": 0,
                    "total": 0,
                    "read": 0,
                    "reading_rate": 0.0,
                    "written": 0,
                    "writing_rate": 0.0,
                },
            }
        },
    )


@app.get("/api/system")
async def wings_system_info(request: Request) -> Response:
    return _wings_resp(
        request,
        {
            "architecture": "x86_64",
            "cpu_count": 0,
            "kernel_version": "atlas",
            "os": "linux",
            "version": "atlas-gateway",
            "bandwidth": {"enabled": False, "ready": False, "reason": None},
        },
    )


@app.get("/api/system/overview")
async def wings_system_overview(request: Request) -> Response:
    total = len(state.meta)
    online = sum(
        1
        for m in state.meta.values()
        if str(m.get("state", "offline")) in ("starting", "running", "stopping")
    )
    return _wings_resp(
        request,
        {
            "version": "atlas-gateway",
            "local_time": dt.datetime.now(dt.timezone.utc).isoformat(),
            "container_type": "none",
            "cpu": {
                "name": "Atlas",
                "brand": "Atlas",
                "vendor_id": "atlas",
                "frequency_mhz": 0,
                "cpu_count": 0,
            },
            "memory": {
                "total_bytes": 0,
                "free_bytes": 0,
                "used_bytes": 0,
                "used_bytes_process": 0,
            },
            "servers": {
                "total": total,
                "online": online,
                "offline": max(0, total - online),
            },
            "architecture": "x86_64",
            "kernel_version": "atlas",
            "upgrade": None,
        },
    )


@app.get("/api/system/ips")
async def wings_system_ips(request: Request) -> Response:
    return _wings_resp(request, {"ips": []})


@app.get("/api/system/load")
async def wings_system_load(request: Request) -> Response:
    return _wings_resp(request, {"load": [0.0, 0.0, 0.0], "cpus": 0, "cpu_percent": 0.0})


@app.get("/api/public/resources")
async def wings_public_resources(request: Request) -> Response:
    return _wings_resp(request, {"disk": {"total": 0, "used": 0}})


@app.get("/api/system/processes")
async def wings_system_processes(request: Request) -> Response:
    return _wings_resp(
        request,
        {
            "host": {"load": [0.0, 0.0, 0.0], "cpus": 0, "cpu_percent": 0.0},
            "containers": [],
            "host_processes": [],
            "span": 60.0,
        },
    )


@app.post("/api/system/orphans")
async def wings_system_orphans(request: Request) -> Response:
    return _wings_resp(request, {"was_loaded": False})


@app.post("/api/deauthorize-user")
@app.post("/api/permissions/invalidate")
@app.post("/api/update")
async def wings_global_noop(request: Request) -> Response:
    return _wings_resp(request, {})


@app.get("/api/servers/{server_uuid}/processes")
async def wings_server_processes(request: Request, server_uuid: str) -> Response:
    return _wings_resp(request, {"container": None, "span": 60.0})


@app.post("/api/servers/{server_uuid}/ws/broadcast")
async def wings_server_ws_broadcast(request: Request, server_uuid: str) -> Response:
    body = await _read_wings_body(request)
    message = body.get("message")
    if isinstance(message, dict):
        event = str(message.get("event", ""))
        args = [str(a) for a in (message.get("args") or [])]
        if event:
            await _broadcast(server_uuid, event, args)
    return _wings_resp(request, {})


@app.post("/api/servers/{server_uuid}/ws/deny")
@app.post("/api/servers/{server_uuid}/ws/permissions")
async def wings_server_ws_noop(request: Request, server_uuid: str) -> Response:
    return _wings_resp(request, {})


@app.get("/api/servers/{server_uuid}/version")
async def wings_server_version(request: Request, server_uuid: str) -> Response:
    raise HTTPException(status_code=404, detail="Version hash is unavailable for this server")


@app.get("/api/servers/utilization")
async def wings_servers_utilization(request: Request) -> Response:
    data = {uuid: _resource_usage(uuid) for uuid in state.meta}
    return _wings_resp(request, data)


@app.get("/api/servers/{server_uuid}/utilization")
async def wings_server_utilization(request: Request, server_uuid: str) -> Response:
    return _wings_resp(request, _resource_usage(server_uuid))


@app.post("/api/servers/reset")
async def wings_servers_reset(request: Request) -> Response:
    return _wings_resp(request, {})


def _server_object(server_uuid: str) -> dict[str, Any]:
    usage = _resource_usage(server_uuid)
    raw_state = usage["state"]
    meta = state.meta.get(server_uuid, {})
    return {
        "state": raw_state,
        "is_suspended": False,
        "utilization": usage,
        "configuration": {
            "uuid": server_uuid,
            "start_on_completion": False,
            "meta": {
                "name": str(meta.get("name") or server_uuid),
                "description": "",
            },
            "suspended": False,
            "invocation": "",
            "skip_egg_scripts": False,
            "entrypoint": None,
            "environment": {},
            "labels": {},
            "backups": [],
            "schedules": [],
            "allocations": {
                "force_outgoing_ip": False,
                "default": None,
                "mappings": {},
            },
            "build": {
                "memory_limit": int(usage["memory_limit_bytes"] // (1024 * 1024)),
                "overhead_memory": 0,
                "swap": 0,
                "io_weight": None,
                "cpu_limit": int(round(usage["cpu_limit_absolute"])),
                "disk_space": 0,
                "threads": None,
                "oom_disabled": False,
                "bandwidth": {"upload": 0, "download": 0},
                "cpu_weight": None,
                "cpu_burst": None,
            },
            "mounts": [],
            "devices": [],
            "firewall": [],
            "egg": {
                "id": "00000000-0000-0000-0000-000000000000",
                "file_denylist": [],
            },
            "container": {
                "image": "",
                "timezone": None,
                "hugepages_passthrough_enabled": False,
                "kvm_passthrough_enabled": False,
                "seccomp": {"remove_allowed": []},
            },
            "auto_kill": {"enabled": False, "seconds": 0},
            "auto_start_behavior": "unless_stopped",
            "features": {
                "startup_cpu_boost": None,
                "runtime_cpu_boost": None,
            },
            "trash": None,
        },
    }


@app.get("/api/servers")
async def wings_servers_list(request: Request) -> Response:
    return _wings_resp(request, [_server_object(uuid) for uuid in state.meta])


@app.get("/api/servers/{server_uuid}")
async def wings_server_get(request: Request, server_uuid: str) -> Response:
    return _wings_resp(request, _server_object(server_uuid))


@app.delete("/api/servers/{server_uuid}")
async def wings_server_delete(request: Request, server_uuid: str) -> Response:
    await delete_sandbox(server_uuid)
    return _wings_resp(request, {})


@app.post("/api/servers/{server_uuid}/reinstall")
async def wings_server_reinstall(request: Request, server_uuid: str) -> Response:
    body = await _read_wings_body(request)
    truncate = bool(body.get("truncate_directory", False))
    try:
        vol = await asyncio.to_thread(_get_volume, server_uuid)
        if truncate:
            def _wipe() -> None:
                try:
                    entries = list(vol.listdir("/"))
                except Exception:
                    entries = []
                for e in entries:
                    p = str(getattr(e, "path", "")).lstrip("/")
                    if not p:
                        continue
                    try:
                        vol.remove_file(p, recursive=True)
                    except Exception:
                        pass

            await asyncio.to_thread(_wipe)
        try:
            await asyncio.to_thread(vol.remove_file, ".atlas_installed")
        except Exception:
            pass
    except Exception:
        pass
    return _wings_resp(request, {})


@app.get("/api/servers/{server_uuid}/files/list")
async def wings_files_list(
    request: Request,
    server_uuid: str,
    directory: str = Query(default="/"),
    page: int = Query(default=1, ge=1),
    per_page: int = Query(default=100, ge=1, le=500),
    sort: str = Query(default="name_asc"),
) -> Response:
    target = _safe_vol_path(directory)
    try:
        vol = await asyncio.to_thread(_get_volume, server_uuid)
        raw_entries = await asyncio.to_thread(vol.listdir, target)
    except HTTPException:
        raise
    except Exception as exc:
        if "not found" in str(exc).lower() or "no such" in str(exc).lower():
            raw_entries = []
        else:
            raise HTTPException(status_code=500, detail=f"Could not list files: {type(exc).__name__}: {exc}") from exc

    entries = [
        _file_entry_to_wings(e)
        for e in raw_entries
        if posixpath.basename(str(getattr(e, "path", "")).rstrip("/")) != ".atlas_installed"
    ]
    entries.sort(key=lambda e: (not e["directory"], e["name"].lower()))
    if sort == "name_desc":
        entries.sort(key=lambda e: (not e["directory"], e["name"].lower()), reverse=True)
    elif sort == "size_desc":
        entries.sort(key=lambda e: (not e["directory"], -e["size"]))
    elif sort == "size_asc":
        entries.sort(key=lambda e: (not e["directory"], e["size"]))

    total = len(entries)
    start = (page - 1) * per_page
    paged = entries[start : start + per_page]
    return _wings_resp(
        request,
        {
            "total": total,
            "filesystem_primary": True,
            "filesystem_writable": True,
            "filesystem_fast": False,
            "entries": paged,
            "uploads": [],
        },
    )


@app.get("/api/servers/{server_uuid}/files/list-directory")
async def wings_files_list_directory(
    request: Request,
    server_uuid: str,
    directory: str = Query(default="/"),
) -> Response:
    target = _safe_vol_path(directory)
    try:
        vol = await asyncio.to_thread(_get_volume, server_uuid)
        raw_entries = await asyncio.to_thread(vol.listdir, target)
    except HTTPException:
        raise
    except Exception:
        raw_entries = []
    entries = [
        _file_entry_to_wings(e)
        for e in raw_entries
        if posixpath.basename(str(getattr(e, "path", "")).rstrip("/")) != ".atlas_installed"
    ]
    return _wings_resp(request, entries)


@app.get("/api/servers/{server_uuid}/files/contents")
async def wings_files_contents(
    server_uuid: str,
    file: str = Query(...),
) -> StreamingResponse:
    target = _safe_vol_path(file).lstrip("/")
    vol = await asyncio.to_thread(_get_volume, server_uuid)

    def _read_bytes() -> bytes:
        buf = io.BytesIO()
        vol.read_file_into_fileobj(target, buf)
        return buf.getvalue()

    try:
        data = await asyncio.to_thread(_read_bytes)
    except Exception as exc:
        raise HTTPException(status_code=404, detail=f"File not found: {file}") from exc
    return StreamingResponse(io.BytesIO(data), media_type="application/octet-stream")


@app.post("/api/servers/{server_uuid}/files/write")
async def wings_files_write(
    request: Request,
    server_uuid: str,
    file: str = Query(...),
) -> Response:
    target = _safe_vol_path(file).lstrip("/")
    content = await request.body()
    vol = await asyncio.to_thread(_get_volume, server_uuid)

    def _upload() -> None:
        with vol.batch_upload(force=True) as batch:
            batch.put_file(io.BytesIO(content), target)

    try:
        await asyncio.to_thread(_upload)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Could not write file: {type(exc).__name__}: {exc}") from exc
    return _wings_resp(request, {"revision_id": None})


@app.post("/api/servers/{server_uuid}/files/create-directory")
async def wings_files_mkdir(request: Request, server_uuid: str) -> Response:
    body = await _read_wings_body(request)
    root = str(body.get("root", "/"))
    name = str(body.get("name", "")).strip()
    if not name:
        raise HTTPException(status_code=400, detail="Directory name is required")
    target = _safe_vol_path(root, name).lstrip("/")
    vol = await asyncio.to_thread(_get_volume, server_uuid)

    def _mkdir() -> None:
        with vol.batch_upload(force=True) as batch:
            batch.put_file(io.BytesIO(b""), f"{target}/.keep")

    try:
        await asyncio.to_thread(_mkdir)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Could not create directory: {type(exc).__name__}: {exc}") from exc
    return _wings_resp(request, {})


@app.post("/api/servers/{server_uuid}/files/delete")
async def wings_files_delete(request: Request, server_uuid: str) -> Response:
    body = await _read_wings_body(request)
    root = str(body.get("root", "/"))
    files = body.get("files") or []
    vol = await asyncio.to_thread(_get_volume, server_uuid)
    deleted = 0
    for f in files:
        target = _safe_vol_path(root, str(f)).lstrip("/")
        try:
            await asyncio.to_thread(vol.remove_file, target, recursive=True)
            deleted += 1
        except Exception:
            pass
    return _wings_resp(request, {"deleted": deleted})


@app.get("/api/servers/{server_uuid}/files/operations")
async def wings_files_operations(request: Request, server_uuid: str) -> Response:
    return _wings_resp(request, {"operations": []})


@app.get("/api/servers/{server_uuid}/files/trash")
async def wings_files_trash(request: Request, server_uuid: str) -> Response:
    return _wings_resp(request, {"total": 0, "entries": []})


@app.get("/api/servers/{server_uuid}/files/revisions")
async def wings_files_revisions(request: Request, server_uuid: str) -> Response:
    return _wings_resp(request, {"revisions": []})


@app.post("/api/servers/{server_uuid}/files/ignore-matches")
async def wings_files_ignore_matches(request: Request, server_uuid: str) -> Response:
    body = await _read_wings_body(request)
    patterns = body.get("patterns") or []
    return _wings_resp(request, {"counts": [0 for _ in patterns]})


@app.get("/api/servers/{server_uuid}/files/directory-sizes")
async def wings_files_dir_sizes(
    request: Request,
    server_uuid: str,
    directory: str = Query(default="/"),
    depth: int = Query(default=2, ge=0, le=10),
) -> Response:
    root = _safe_vol_path(directory)
    vol = await asyncio.to_thread(_get_volume, server_uuid)

    def _compute() -> dict[str, Any]:
        max_entries = 2000
        truncated = False
        try:
            raw_entries = list(vol.listdir(root, recursive=True))
        except Exception:
            raw_entries = []
        if len(raw_entries) > max_entries:
            raw_entries = raw_entries[:max_entries]
            truncated = True

        root_rel = root.strip("/")
        files_size = 0
        total_size = 0
        child_totals: dict[str, int] = {}

        for e in raw_entries:
            if int(getattr(e, "type", 1)) != 1:
                continue
            p = str(getattr(e, "path", "")).strip("/")
            if posixpath.basename(p) == ".atlas_installed":
                continue
            size = int(getattr(e, "size", 0) or 0)
            total_size += size
            sub = p[len(root_rel) :].lstrip("/") if root_rel and p.startswith(root_rel) else p
            if "/" not in sub:
                files_size += size
            else:
                top = sub.split("/", 1)[0]
                child_totals[top] = child_totals.get(top, 0) + size

        children = []
        if depth > 0:
            for name, sz in sorted(child_totals.items(), key=lambda kv: -kv[1]):
                children.append(
                    {
                        "name": name,
                        "size": sz,
                        "size_physical": sz,
                        "files_size": sz,
                        "inaccessible_size": 0,
                        "other_size": 0,
                        "other_count": 0,
                        "truncated": False,
                        "children": [],
                    }
                )
        return {
            "name": posixpath.basename(root_rel) or "/",
            "size": total_size,
            "size_physical": total_size,
            "files_size": files_size,
            "inaccessible_size": 0,
            "other_size": 0,
            "other_count": 0,
            "truncated": truncated,
            "children": children,
        }

    return _wings_resp(request, await asyncio.to_thread(_compute))


@app.post("/api/servers/{server_uuid}/files/chmod")
@app.put("/api/servers/{server_uuid}/files/chmod")
async def wings_files_chmod(request: Request, server_uuid: str) -> Response:
    body = await _read_wings_body(request)
    files = body.get("files") or []
    return _wings_resp(request, {"updated": len(files)})


def _assert_safe_pull_url(url: str) -> None:
    parsed = urllib.parse.urlparse(url)
    if parsed.scheme not in ("http", "https"):
        raise HTTPException(status_code=400, detail="Only http and https URLs are allowed")
    host = parsed.hostname
    if not host:
        raise HTTPException(status_code=400, detail="Invalid download URL")
    try:
        infos = socket.getaddrinfo(host, None)
    except Exception as exc:
        raise HTTPException(status_code=400, detail="Could not resolve download host") from exc
    for info in infos:
        ip_str = info[4][0]
        try:
            ip = ipaddress.ip_address(ip_str)
        except ValueError:
            continue
        if (
            ip.is_private
            or ip.is_loopback
            or ip.is_link_local
            or ip.is_multicast
            or ip.is_reserved
            or ip.is_unspecified
        ):
            raise HTTPException(status_code=400, detail="Download URL resolves to a blocked address")


@app.get("/api/servers/{server_uuid}/files/pull")
async def wings_files_pull_list(request: Request, server_uuid: str) -> Response:
    return _wings_resp(request, {"downloads": []})


@app.post("/api/servers/{server_uuid}/files/pull")
async def wings_files_pull(request: Request, server_uuid: str) -> Response:
    import urllib.request

    body = await _read_wings_body(request)
    root = str(body.get("root", "/"))
    url = str(body.get("url", "")).strip()
    file_name = body.get("file_name")
    if not url:
        raise HTTPException(status_code=400, detail="Download URL is required")
    await asyncio.to_thread(_assert_safe_pull_url, url)

    def _download() -> dict[str, Any]:
        req = urllib.request.Request(url, headers={"User-Agent": "plugged-host-atlas/1.0"})
        with urllib.request.urlopen(req, timeout=120) as resp:
            data = resp.read(256 * 1024 * 1024)
            fname = str(file_name).strip() if file_name else posixpath.basename(url.split("?")[0]) or "download.bin"
            return {"name": posixpath.basename(fname), "data": data}

    try:
        dl = await asyncio.to_thread(_download)
        target = _safe_vol_path(root, dl["name"]).lstrip("/")
        vol = await asyncio.to_thread(_get_volume, server_uuid)

        def _upload() -> None:
            with vol.batch_upload(force=True) as batch:
                batch.put_file(io.BytesIO(dl["data"]), target)

        await asyncio.to_thread(_upload)
        return _wings_resp(request, {})
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Could not download file: {type(exc).__name__}: {exc}") from exc


@app.post("/api/servers/{server_uuid}/files/stat")
async def wings_files_stat(request: Request, server_uuid: str) -> Response:
    body = await _read_wings_body(request)
    root = str(body.get("root", "/"))
    files = body.get("files") or []
    wanted = {posixpath.basename(str(f).rstrip("/")) for f in files}
    try:
        vol = await asyncio.to_thread(_get_volume, server_uuid)
        raw_entries = await asyncio.to_thread(vol.listdir, _safe_vol_path(root))
    except Exception:
        raw_entries = []
    entries = [
        _file_entry_to_wings(e)
        for e in raw_entries
        if posixpath.basename(str(getattr(e, "path", "")).rstrip("/")) in wanted
    ]
    return _wings_resp(request, {"entries": entries})


@app.get("/api/servers/{server_uuid}/files/lines")
async def wings_files_lines(
    request: Request,
    server_uuid: str,
    file: str = Query(...),
    start_line: int = Query(default=1, ge=1),
    end_line: int = Query(default=500, ge=1),
) -> Response:
    target = _safe_vol_path(file).lstrip("/")
    vol = await asyncio.to_thread(_get_volume, server_uuid)

    def _read_lines() -> dict[str, Any]:
        buf = io.BytesIO()
        vol.read_file_into_fileobj(target, buf)
        lines = buf.getvalue().decode("utf-8", errors="replace").splitlines(True)
        total = len(lines)
        s = max(1, start_line)
        e = min(total, end_line)
        return {
            "start_line": s if s <= total else None,
            "end_line": e if s <= total else None,
            "content": "".join(lines[s - 1 : e]),
            "eof": e >= total,
        }

    try:
        return _wings_resp(request, await asyncio.to_thread(_read_lines))
    except Exception as exc:
        raise HTTPException(status_code=404, detail=f"File not found: {file}") from exc


@app.get("/api/servers/{server_uuid}/files/fingerprints")
async def wings_files_fingerprints(
    request: Request,
    server_uuid: str,
    algorithm: str = Query(default="sha256"),
    files: list[str] = Query(default=[]),
) -> Response:
    algo = algorithm.lower().replace("-", "")
    if algo not in ("md5", "sha1", "sha256", "sha512"):
        algo = "sha256"
    vol = await asyncio.to_thread(_get_volume, server_uuid)
    out: dict[str, str] = {}
    for f in files:
        target = _safe_vol_path(f).lstrip("/")
        try:
            def _hash(t: str = target) -> str:
                buf = io.BytesIO()
                vol.read_file_into_fileobj(t, buf)
                return hashlib.new(algo, buf.getvalue()).hexdigest()

            out[f] = await asyncio.to_thread(_hash)
        except Exception:
            continue
    return _wings_resp(request, {"fingerprints": out})


@app.post("/api/servers/{server_uuid}/files/copy")
async def wings_files_copy(request: Request, server_uuid: str) -> Response:
    body = await _read_wings_body(request)
    src = _safe_vol_path(str(body.get("path", "/"))).lstrip("/")
    name = body.get("name")
    parent = posixpath.dirname(src)
    dst_name = posixpath.basename(str(name).strip()) if name else f"copy-{posixpath.basename(src)}"
    dst = posixpath.normpath(posixpath.join(parent, dst_name)).lstrip("/")
    vol = await asyncio.to_thread(_get_volume, server_uuid)
    try:
        await asyncio.to_thread(vol.copy_files, [src], dst)
        parent_dir = "/" + posixpath.dirname(dst).strip("/")
        raw_entries = await asyncio.to_thread(vol.listdir, parent_dir)
        for e in raw_entries:
            if posixpath.basename(str(getattr(e, "path", "")).rstrip("/")) == dst_name:
                return _wings_resp(request, _file_entry_to_wings(e))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Could not copy file: {exc}") from exc
    now_ts = dt.datetime.now(dt.timezone.utc).isoformat()
    return _wings_resp(
        request,
        {
            "name": dst_name,
            "mode": "-rw-r--r--",
            "mode_bits": "0644",
            "size": 0,
            "size_physical": 0,
            "editable": False,
            "inner_editable": False,
            "directory": False,
            "file": True,
            "symlink": False,
            "virtual": False,
            "mime": mimetypes.guess_type(dst_name)[0] or "application/octet-stream",
            "created": now_ts,
            "modified": now_ts,
        },
    )


@app.post("/api/servers/{server_uuid}/files/copy-many")
async def wings_files_copy_many(request: Request, server_uuid: str) -> Response:
    body = await _read_wings_body(request)
    root = str(body.get("root", "/"))
    files = body.get("files") or []
    vol = await asyncio.to_thread(_get_volume, server_uuid)
    copied = 0
    for item in files:
        if not isinstance(item, dict):
            continue
        src = _safe_vol_path(root, str(item.get("from", ""))).lstrip("/")
        dst = _safe_vol_path(root, str(item.get("to", ""))).lstrip("/")
        if src and dst:
            await asyncio.to_thread(vol.copy_files, [src], dst)
            copied += 1
    return _wings_resp(request, {"copied": copied, "skipped": []})


@app.post("/api/servers/{server_uuid}/files/compress")
async def wings_files_compress(request: Request, server_uuid: str) -> Response:
    body = await _read_wings_body(request)
    root = str(body.get("root", "/"))
    files = [str(f) for f in (body.get("files") or []) if f]
    fmt = str(body.get("format", "tar_gz")).lower()
    raw_name = body.get("name")
    ext_map = {
        "tar": ".tar",
        "tar_gz": ".tar.gz",
        "tar_bz2": ".tar.bz2",
        "tar_xz": ".tar.xz",
        "zip": ".zip",
    }
    ext = ext_map.get(fmt, ".tar.gz")
    if fmt not in ext_map:
        fmt = "tar_gz"
    stamp = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H-%M-%SZ")
    archive_name = posixpath.basename(str(raw_name).strip()) if raw_name else f"archive-{stamp}{ext}"
    if not archive_name.endswith(ext):
        archive_name = f"{archive_name}{ext}"
    dest = _safe_vol_path(root, archive_name).lstrip("/")
    root_clean = _safe_vol_path(root).strip("/")
    vol = await asyncio.to_thread(_get_volume, server_uuid)

    def _collect_and_pack() -> int:
        to_pack: list[tuple[str, str, int]] = []
        for f in files:
            target = _safe_vol_path(root, f)
            rel_base = target.lstrip("/")
            try:
                entries = list(vol.listdir(target, recursive=True))
            except Exception:
                entries = []
            if not entries:
                arcname = rel_base[len(root_clean) :].lstrip("/") if root_clean and rel_base.startswith(root_clean) else posixpath.basename(rel_base)
                to_pack.append((rel_base, arcname or posixpath.basename(rel_base), 0))
            else:
                for e in entries:
                    if int(getattr(e, "type", 1)) != 1:
                        continue
                    p = str(getattr(e, "path", "")).lstrip("/")
                    if posixpath.basename(p) == ".atlas_installed":
                        continue
                    arcname = p[len(root_clean) :].lstrip("/") if root_clean and p.startswith(root_clean) else p
                    to_pack.append((p, arcname or posixpath.basename(p), int(getattr(e, "mtime", 0) or 0)))

        out = io.BytesIO()
        if fmt == "zip":
            with zipfile.ZipFile(out, mode="w", compression=zipfile.ZIP_DEFLATED) as zf:
                for vol_path, arcname, _mtime in to_pack:
                    buf = io.BytesIO()
                    try:
                        vol.read_file_into_fileobj(vol_path, buf)
                    except Exception:
                        continue
                    zf.writestr(arcname, buf.getvalue())
        else:
            mode_map = {"tar": "w", "tar_gz": "w:gz", "tar_bz2": "w:bz2", "tar_xz": "w:xz"}
            with tarfile.open(fileobj=out, mode=mode_map[fmt]) as tf:
                for vol_path, arcname, mtime in to_pack:
                    buf = io.BytesIO()
                    try:
                        vol.read_file_into_fileobj(vol_path, buf)
                    except Exception:
                        continue
                    data = buf.getvalue()
                    info = tarfile.TarInfo(name=arcname)
                    info.size = len(data)
                    info.mtime = mtime
                    tf.addfile(info, io.BytesIO(data))

        payload = out.getvalue()
        with vol.batch_upload(force=True) as batch:
            batch.put_file(io.BytesIO(payload), dest)
        return len(payload)

    try:
        size = await asyncio.to_thread(_collect_and_pack)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Could not create archive: {type(exc).__name__}: {exc}") from exc

    now_ts = dt.datetime.now(dt.timezone.utc).isoformat()
    return _wings_resp(
        request,
        {
            "name": archive_name,
            "mode": "-rw-r--r--",
            "mode_bits": "0644",
            "size": size,
            "size_physical": size,
            "editable": False,
            "inner_editable": False,
            "directory": False,
            "file": True,
            "symlink": False,
            "virtual": False,
            "mime": mimetypes.guess_type(archive_name)[0] or "application/octet-stream",
            "created": now_ts,
            "modified": now_ts,
        },
    )


@app.post("/api/servers/{server_uuid}/files/decompress")
async def wings_files_decompress(request: Request, server_uuid: str) -> Response:
    body = await _read_wings_body(request)
    root = str(body.get("root", "/"))
    fname = str(body.get("file", "")).strip()
    if not fname:
        raise HTTPException(status_code=400, detail="Archive file is required")
    target = _safe_vol_path(root, fname).lstrip("/")
    vol = await asyncio.to_thread(_get_volume, server_uuid)

    def _extract() -> None:
        buf = io.BytesIO()
        vol.read_file_into_fileobj(target, buf)
        raw = buf.getvalue()
        max_total = 512 * 1024 * 1024
        total_out = 0
        extracted: list[tuple[str, bytes]] = []
        lower = fname.lower()
        if lower.endswith(".zip"):
            with zipfile.ZipFile(io.BytesIO(raw), mode="r") as zf:
                for info in zf.infolist():
                    if info.is_dir():
                        continue
                    member = info.filename.lstrip("/")
                    if not member or ".." in member.split("/"):
                        continue
                    data = zf.read(info.filename)
                    total_out += len(data)
                    if total_out > max_total:
                        raise HTTPException(status_code=413, detail="Archive exceeds maximum extracted size")
                    dest = _safe_vol_path(root, member).lstrip("/")
                    extracted.append((dest, data))
        elif any(lower.endswith(s) for s in (".tar", ".tar.gz", ".tgz", ".tar.bz2", ".tbz2", ".tar.xz", ".txz")):
            with tarfile.open(fileobj=io.BytesIO(raw), mode="r:*") as tf:
                for m in tf.getmembers():
                    if not m.isfile():
                        continue
                    member = m.name.lstrip("/")
                    if not member or ".." in member.split("/"):
                        continue
                    fobj = tf.extractfile(m)
                    if fobj is None:
                        continue
                    data = fobj.read()
                    total_out += len(data)
                    if total_out > max_total:
                        raise HTTPException(status_code=413, detail="Archive exceeds maximum extracted size")
                    dest = _safe_vol_path(root, member).lstrip("/")
                    extracted.append((dest, data))
        else:
            raise HTTPException(status_code=400, detail="Unsupported archive format")

        if extracted:
            with vol.batch_upload(force=True) as batch:
                for dest, data in extracted:
                    batch.put_file(io.BytesIO(data), dest)

    try:
        await asyncio.to_thread(_extract)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Could not extract archive: {type(exc).__name__}: {exc}") from exc
    return _wings_resp(request, {})


@app.post("/api/servers/{server_uuid}/files/search")
async def wings_files_search(request: Request, server_uuid: str) -> Response:
    body = await _read_wings_body(request)
    root = _safe_vol_path(str(body.get("root", "/")))
    per_page = max(1, min(200, int(body.get("per_page", 50) or 50)))
    pf = body.get("path_filter") or {}
    includes = [str(p).lower().strip("*") for p in (pf.get("include") or []) if p]
    try:
        vol = await asyncio.to_thread(_get_volume, server_uuid)
        raw_entries = await asyncio.to_thread(vol.listdir, root, recursive=True)
    except Exception:
        raw_entries = []
    results = []
    for e in raw_entries:
        rel = str(getattr(e, "path", "")).rstrip("/")
        name = posixpath.basename(rel)
        if name == ".atlas_installed":
            continue
        if includes and not any(inc in rel.lower() for inc in includes):
            continue
        results.append(_file_entry_to_wings(e))
        if len(results) >= per_page:
            break
    return _wings_resp(request, {"results": results, "content_matches": None})


@app.get("/api/servers/{server_uuid}/files/largest-directories")
async def wings_files_largest_dirs(
    request: Request,
    server_uuid: str,
    directory: str = Query(default="/"),
) -> Response:
    try:
        vol = await asyncio.to_thread(_get_volume, server_uuid)
        raw_entries = await asyncio.to_thread(vol.listdir, _safe_vol_path(directory))
    except Exception:
        raw_entries = []
    dirs = [_file_entry_to_wings(e) for e in raw_entries if int(getattr(e, "type", 1)) == 2]
    dirs.sort(key=lambda e: -e["size"])
    return _wings_resp(request, dirs)


@app.post("/api/servers/{server_uuid}/files/trash")
async def wings_files_trash_add(request: Request, server_uuid: str) -> Response:
    return _wings_resp(request, {"entries": [], "skipped": []})


@app.delete("/api/servers/{server_uuid}/files/trash")
@app.post("/api/servers/{server_uuid}/files/trash/purge")
async def wings_files_trash_delete(request: Request, server_uuid: str) -> Response:
    return _wings_resp(request, {"deleted": 0})


@app.post("/api/servers/{server_uuid}/files/trash/restore")
async def wings_files_trash_restore(request: Request, server_uuid: str) -> Response:
    return _wings_resp(request, {"restored": []})


@app.get("/api/servers/{server_uuid}/logs")
@app.get("/api/servers/{server_uuid}/logs/install")
async def wings_server_logs(server_uuid: str, lines: int = Query(default=200, ge=1, le=5000)) -> Response:
    buf = list(_log_buf(server_uuid))[-lines:]
    text = "\n".join(buf) + ("\n" if buf else "")
    return Response(content=text, media_type="text/plain; charset=utf-8")


@app.post("/api/servers/{server_uuid}/commands")
async def wings_server_commands(request: Request, server_uuid: str) -> Response:
    body = await _read_wings_body(request)
    commands = body.get("commands") or []
    sb = state.sandboxes.get(server_uuid)
    if sb is None:
        raise HTTPException(status_code=417, detail="Server is offline")
    for cmd in commands:
        await asyncio.to_thread(_write_stdin, sb, f"{cmd}\n")
    return _wings_resp(request, {})


@app.post("/api/servers/{server_uuid}/sync")
async def wings_server_noop(request: Request, server_uuid: str) -> Response:
    return _wings_resp(request, {})


@app.post("/api/servers/{server_uuid}/install/abort")
async def wings_server_install_abort(request: Request, server_uuid: str) -> Response:
    # Returning 409 makes the panel's cancel-install endpoint clear a stale INSTALLING status.
    raise HTTPException(status_code=409, detail="Server is not installing")


@app.post("/api/servers/{server_uuid}/power")
async def wings_server_power(request: Request, server_uuid: str) -> Response:
    body = await _read_wings_body(request)
    action = str(body.get("action", "")).lower()
    if action in ("stop", "kill"):
        await stop_sandbox(server_uuid)
    return _wings_resp(request, {})


def _cors_headers(request: Request) -> dict[str, str]:
    origin = request.headers.get("origin") or "https://panel.plugged.host"
    return {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
        "Access-Control-Allow-Headers": "Authorization, Content-Type, X-Requested-With",
        "Access-Control-Allow-Credentials": "true",
    }


@app.options("/upload/file")
@app.options("/download/file")
@app.options("/download/directory")
@app.options("/download/files")
async def browser_file_options(request: Request) -> Response:
    return Response(status_code=204, headers=_cors_headers(request))


@app.post("/upload/file")
async def upload_file_post(
    request: Request,
    token: str = Query(...),
    directory: str = Query(default="/"),
) -> Response:
    claims = _verify_node_jwt(token, required_scope="file-upload")
    server_uuid = str(claims.get("server_uuid", "")).strip()
    if not server_uuid:
        raise HTTPException(status_code=401, detail="Missing server_uuid in token")
    form = await request.form()
    files = form.getlist("files")
    if not files:
        raise HTTPException(status_code=400, detail="No files uploaded")
    vol = await asyncio.to_thread(_get_volume, server_uuid)
    uploaded: list[tuple[str, bytes]] = []
    for item in files:
        fname = posixpath.basename(getattr(item, "filename", "") or "file")
        data = await item.read()
        target = _safe_vol_path(directory, fname).lstrip("/")
        uploaded.append((target, data))

    def _batch() -> None:
        with vol.batch_upload(force=True) as batch:
            for target, data in uploaded:
                batch.put_file(io.BytesIO(data), target)

    await asyncio.to_thread(_batch)
    return JSONResponse(content={}, headers=_cors_headers(request))


@app.get("/download/file")
async def download_file_get(request: Request, token: str = Query(...)) -> Response:
    claims = _verify_node_jwt(token, required_scope="file-download")
    server_uuid = str(claims.get("server_uuid", "")).strip()
    file_path = str(claims.get("file_path", "")).strip()
    if not server_uuid or not file_path:
        raise HTTPException(status_code=401, detail="Invalid download token")
    target = _safe_vol_path(file_path).lstrip("/")
    vol = await asyncio.to_thread(_get_volume, server_uuid)

    def _read() -> bytes:
        buf = io.BytesIO()
        vol.read_file_into_fileobj(target, buf)
        return buf.getvalue()

    try:
        data = await asyncio.to_thread(_read)
    except Exception as exc:
        raise HTTPException(status_code=404, detail="File not found") from exc
    fname = posixpath.basename(target) or "file"
    headers = {**_cors_headers(request), "Content-Disposition": f'attachment; filename="{fname}"'}
    return Response(content=data, media_type="application/octet-stream", headers=headers)


@app.get("/download/directory")
async def download_directory_get(request: Request, token: str = Query(...)) -> Response:
    claims = _verify_node_jwt(token, required_scope="file-download")
    server_uuid = str(claims.get("server_uuid", "")).strip()
    file_path = str(claims.get("file_path", "/")).strip() or "/"
    if file_path == ".":
        file_path = "/"
    if not server_uuid:
        raise HTTPException(status_code=401, detail="Invalid download token")
    vol = await asyncio.to_thread(_get_volume, server_uuid)

    def _build_tar() -> bytes:
        out = io.BytesIO()
        root = _safe_vol_path(file_path)
        entries = vol.listdir(root, recursive=True)
        with tarfile.open(fileobj=out, mode="w:gz") as tf:
            for e in entries:
                if int(getattr(e, "type", 1)) != 1:
                    continue
                p = str(getattr(e, "path", "")).lstrip("/")
                if p == ".atlas_installed":
                    continue
                buf = io.BytesIO()
                try:
                    vol.read_file_into_fileobj(p, buf)
                except Exception:
                    continue
                data = buf.getvalue()
                info = tarfile.TarInfo(name=p)
                info.size = len(data)
                info.mtime = int(getattr(e, "mtime", 0) or 0)
                tf.addfile(info, io.BytesIO(data))
        return out.getvalue()

    archive = await asyncio.to_thread(_build_tar)
    headers = {**_cors_headers(request), "Content-Disposition": 'attachment; filename="archive.tar.gz"'}
    return Response(content=archive, media_type="application/gzip", headers=headers)


@app.websocket("/api/system/stats/ws")
async def wings_system_stats_ws(ws: WebSocket) -> None:
    await ws.accept()
    try:
        while True:
            await ws.send_text(json.dumps({
                "cpu": {"used": 0.0, "threads": 0, "model": "Atlas"},
                "network": {"received": 0, "received_packets": 0, "receiving_rate": 0.0, "received_packets_rate": 0.0, "sent": 0, "sent_packets": 0, "sending_rate": 0.0, "sending_packets_rate": 0.0},
                "memory": {"used": 0, "used_process": 0, "total": 0},
                "disk": {"used": 0, "total": 0, "read": 0, "reading_rate": 0.0, "written": 0, "writing_rate": 0.0},
            }))
            await asyncio.sleep(5)
    except Exception:
        return


@app.websocket("/api/servers/utilization/ws")
async def wings_utilization_ws(ws: WebSocket) -> None:
    await ws.accept()
    try:
        while True:
            await ws.send_text(json.dumps({uuid: _resource_usage(uuid) for uuid in state.meta}))
            await asyncio.sleep(5)
    except Exception:
        return


@app.put("/api/servers/{server_uuid}/files/rename")
async def wings_files_rename(request: Request, server_uuid: str) -> Response:
    body = await _read_wings_body(request)
    root = str(body.get("root", "/"))
    files = body.get("files") or []
    vol = await asyncio.to_thread(_get_volume, server_uuid)
    renamed = 0
    for item in files:
        if not isinstance(item, dict):
            continue
        src = _safe_vol_path(root, str(item.get("from", ""))).lstrip("/")
        dst = _safe_vol_path(root, str(item.get("to", ""))).lstrip("/")
        if not src or not dst:
            continue
        try:
            await asyncio.to_thread(vol.rename, src, dst)
            renamed += 1
        except Exception as exc:
            raise HTTPException(status_code=500, detail=f"Could not rename file: {exc}") from exc
    return _wings_resp(request, {"renamed": renamed})


@app.websocket("/api/servers/{server_uuid}/ws")
async def wings_console_ws(ws: WebSocket, server_uuid: str) -> None:
    await ws.accept()
    peers = state.sockets.setdefault(server_uuid, set())
    authenticated = False
    state.socket_binary[id(ws)] = False

    def _current_state() -> str:
        raw_state = state.meta.get(server_uuid, {}).get("state", "offline")
        return raw_state if raw_state in ("offline", "starting", "running", "stopping") else "offline"

    try:
        while True:
            message = await ws.receive()
            if message.get("type") == "websocket.disconnect":
                break

            event: str | None = None
            args: list[Any] = []
            raw_bytes = message.get("bytes")
            raw_text = message.get("text")
            if raw_bytes:
                state.socket_binary[id(ws)] = True
                try:
                    decoded = msgpack.unpackb(raw_bytes, raw=False)
                except Exception:
                    continue
                if isinstance(decoded, (list, tuple)) and len(decoded) >= 1:
                    event = str(decoded[0])
                    args = list(decoded[1]) if len(decoded) >= 2 and isinstance(decoded[1], (list, tuple)) else []
                elif isinstance(decoded, dict):
                    event = str(decoded.get("event", ""))
                    args = list(decoded.get("args") or [])
            elif raw_text:
                try:
                    msg = json.loads(raw_text)
                except Exception:
                    continue
                if not isinstance(msg, dict):
                    continue
                event = str(msg.get("event", ""))
                args = list(msg.get("args") or [])
            else:
                continue

            if not event:
                continue

            if event == "ping":
                await _send_ws(ws, "pong", [])
            elif event == "auth":
                token = str(args[0]) if args else ""
                try:
                    claims = _verify_node_jwt(token, required_scope="websocket")
                    tok_srv = str(claims.get("server_uuid", "")).strip()
                    if tok_srv != server_uuid:
                        raise HTTPException(status_code=403, detail="Token is for a different server")
                except HTTPException as exc:
                    authenticated = False
                    peers.discard(ws)
                    await _send_ws(ws, "jwt error", [str(exc.detail)])
                    continue
                authenticated = True
                peers.add(ws)
                await _send_ws(ws, "auth success", [])
                await _send_ws(ws, "status", [_current_state()])
                await _send_ws(ws, "stats", [_stats_payload(server_uuid)])
            elif event == "configure socket":
                if len(args) >= 2 and str(args[0]) == "transmission mode":
                    mode = str(args[1]).lower()
                    if mode == "binary":
                        state.socket_binary[id(ws)] = True
                    elif mode == "text":
                        state.socket_binary[id(ws)] = False
            elif not authenticated:
                continue
            elif event == "send status":
                await _send_ws(ws, "status", [_current_state()])
            elif event == "send stats":
                await _send_ws(ws, "stats", [_stats_payload(server_uuid)])
            elif event == "send logs":
                buf = _log_buf(server_uuid)
                if not buf:
                    await _send_ws(ws, "console output", ["[Atlas] Server is offline. Press Start to launch your container."])
                else:
                    for line in list(buf):
                        await _send_ws(ws, "console output", [line])
            elif event == "send command":
                sb = state.sandboxes.get(server_uuid)
                if sb is not None and args:
                    try:
                        await asyncio.to_thread(_write_stdin, sb, f"{args[0]}\n")
                    except Exception as exc:
                        await _emit_log(server_uuid, f"[Atlas] Command failed: {exc}")
            elif event == "set state":
                action = str(args[0]) if args else ""
                if action in ("stop", "kill"):
                    await stop_sandbox(server_uuid)
    except Exception:
        return
    finally:
        peers.discard(ws)
        state.socket_binary.pop(id(ws), None)


def _write_stdin(sb: Any, data: str) -> None:
    sb.stdin.write(data.encode("utf-8"))
    sb.stdin.drain()
