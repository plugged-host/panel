"""Private Atlas Gateway service.

Bridges the Rust plugged.host panel (and browser console WebSockets via nginx)
to the official Modal Python SDK (`modal.Sandbox`, `modal.Volume`, `unencrypted_ports`).

Never include provider names in user-facing error payloads.
"""

from __future__ import annotations

import asyncio
import datetime as dt
import os
from typing import Any

from fastapi import Depends, FastAPI, Header, HTTPException, WebSocket, WebSocketDisconnect
from pydantic import BaseModel, Field

app = FastAPI(title="Atlas Gateway", docs_url=None, redoc_url=None, openapi_url=None)

# Supported Modal regions exposed cleanly under Atlas codes
DEFAULT_REGIONS = [
    {"code": "us", "label": "United States", "broad": True},
    {"code": "us-east", "label": "US East", "broad": False},
    {"code": "us-west", "label": "US West", "broad": False},
    {"code": "eu", "label": "Europe", "broad": True},
    {"code": "eu-west", "label": "EU West", "broad": False},
    {"code": "eu-central", "label": "EU Central", "broad": False},
    {"code": "ap", "label": "Asia Pacific", "broad": True},
    {"code": "ap-south", "label": "Mumbai, IN", "broad": False},
    {"code": "ap-southeast-1", "label": "Singapore, SG", "broad": False},
    {"code": "ap-southeast-2", "label": "Sydney, AU", "broad": False},
    {"code": "ap-northeast-1", "label": "Tokyo, JP", "broad": False},
]


def _import_modal():
    import modal  # type: ignore[import-untyped]

    return modal


class GatewayState:
    def __init__(self) -> None:
        self.shared_secret = os.environ.get("ATLAS_GATEWAY_SECRET", "")
        self.token_id = os.environ.get("MODAL_TOKEN_ID", "")
        self.token_secret = os.environ.get("MODAL_TOKEN_SECRET", "")
        self.sandboxes: dict[str, Any] = {}
        self.meta: dict[str, dict[str, Any]] = {}


state = GatewayState()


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


@app.get("/internal/health", dependencies=[Depends(require_secret)])
async def health() -> dict[str, Any]:
    return {"ok": True, "configured": bool(state.token_id and state.token_secret)}


@app.post("/internal/credentials", dependencies=[Depends(require_secret)])
async def set_credentials(body: CredentialsBody) -> dict[str, bool]:
    state.token_id = body.token_id
    state.token_secret = body.token_secret
    os.environ["MODAL_TOKEN_ID"] = body.token_id
    os.environ["MODAL_TOKEN_SECRET"] = body.token_secret
    return {"ok": True}


@app.get("/internal/regions", dependencies=[Depends(require_secret)])
async def list_regions() -> dict[str, Any]:
    return {"regions": DEFAULT_REGIONS}


@app.post("/internal/sandboxes/{server_uuid}/ensure-volume", dependencies=[Depends(require_secret)])
async def ensure_volume(server_uuid: str) -> dict[str, str]:
    volume_name = f"ph-atlas-{server_uuid}"
    modal = _import_modal()
    vol = await asyncio.to_thread(modal.Volume.from_name, volume_name, create_if_missing=True)
    volume_id = getattr(vol, "object_id", None) or volume_name
    return {"volume_id": str(volume_id), "volume_name": volume_name}


@app.post("/internal/sandboxes/{server_uuid}/start", dependencies=[Depends(require_secret)])
async def start_sandbox(server_uuid: str, body: StartBody) -> dict[str, Any]:
    if len(body.tcp_ports) > 3:
        raise HTTPException(status_code=400, detail="Atlas supports at most 3 forwarded TCP ports.")

    modal = _import_modal()
    modal_app = await asyncio.to_thread(modal.App.lookup, "ph-atlas-servers", create_if_missing=True)
    vol = await asyncio.to_thread(modal.Volume.from_name, body.volume_name, create_if_missing=True)
    image = modal.Image.from_registry(body.image)

    # Stop any stale instance before booting a fresh sandbox attached to the same volume
    prev = state.sandboxes.pop(server_uuid, None)
    if prev is not None:
        try:
            await asyncio.to_thread(prev.terminate)
        except Exception:
            pass

    cpu_cores = max(0.25, body.cpu_millicores / 1000.0)
    sb = await asyncio.to_thread(
        modal.Sandbox.create,
        "sh",
        "-lc",
        body.startup,
        app=modal_app,
        image=image,
        region=[body.region],
        cpu=cpu_cores,
        memory=body.memory_mb,
        timeout=body.timeout_seconds,
        volumes={"/home/container": vol},
        unencrypted_ports=body.tcp_ports,
        env=body.env,
    )

    tunnels = await asyncio.to_thread(sb.tunnels)
    endpoints: list[dict[str, Any]] = []
    for internal_port in body.tcp_ports:
        t = tunnels.get(internal_port)
        if t is None:
            continue
        host, port = t.tcp_socket
        endpoints.append({"internal_port": internal_port, "host": host, "port": int(port)})

    expires_at = dt.datetime.now(dt.timezone.utc) + dt.timedelta(seconds=body.timeout_seconds)
    sandbox_id = str(getattr(sb, "object_id", ""))
    state.sandboxes[server_uuid] = sb
    state.meta[server_uuid] = {
        "sandbox_id": sandbox_id,
        "state": "running",
        "expires_at": expires_at.isoformat(),
        "tunnel_endpoints": endpoints,
        "volume_name": body.volume_name,
    }
    return state.meta[server_uuid]


@app.post("/internal/sandboxes/{server_uuid}/stop", dependencies=[Depends(require_secret)])
async def stop_sandbox(server_uuid: str) -> dict[str, Any]:
    sb = state.sandboxes.pop(server_uuid, None)
    if sb is not None:
        await asyncio.to_thread(sb.terminate)
    meta = {
        "sandbox_id": None,
        "state": "stopped",
        "expires_at": None,
        "tunnel_endpoints": [],
    }
    state.meta[server_uuid] = meta
    return meta


@app.delete("/internal/sandboxes/{server_uuid}", dependencies=[Depends(require_secret)])
async def delete_sandbox(server_uuid: str) -> dict[str, bool]:
    sb = state.sandboxes.pop(server_uuid, None)
    if sb is not None:
        try:
            await asyncio.to_thread(sb.terminate)
        except Exception:
            pass
    meta = state.meta.pop(server_uuid, None)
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
    try:
        await ws.send_json({"event": "auth success"})
        meta = state.meta.get(server_uuid, {"state": "offline"})
        await ws.send_json({"event": "status", "args": [meta.get("state", "offline")]})
        while True:
            msg = await ws.receive_json()
            event = msg.get("event")
            if event == "send command":
                sb = state.sandboxes.get(server_uuid)
                args = msg.get("args") or []
                if sb is not None and args:
                    try:
                        sb.stdin.write(f"{args[0]}\n".encode("utf-8"))
                        sb.stdin.drain()
                    except Exception:
                        pass
            elif event == "set state":
                action = (msg.get("args") or [""])[0]
                if action in ("stop", "kill") and server_uuid in state.sandboxes:
                    await stop_sandbox(server_uuid)
                    await ws.send_json({"event": "status", "args": ["offline"]})
    except WebSocketDisconnect:
        return
