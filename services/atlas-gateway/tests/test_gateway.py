from fastapi.testclient import TestClient

import main


def test_requires_shared_secret(monkeypatch):
    monkeypatch.setattr(main.state, "shared_secret", "test-secret")
    client = TestClient(main.app)

    assert client.get("/internal/health").status_code == 401
    res = client.get("/internal/health", headers={"X-Atlas-Secret": "test-secret"})
    assert res.status_code == 200
    assert res.json()["ok"] is True


def test_regions_have_no_provider_names(monkeypatch):
    monkeypatch.setattr(main.state, "shared_secret", "test-secret")
    client = TestClient(main.app)

    res = client.get("/internal/regions", headers={"X-Atlas-Secret": "test-secret"})
    assert res.status_code == 200
    regions = res.json()["regions"]
    assert len(regions) >= 5
    for r in regions:
        assert "modal" not in r["label"].lower()


def test_rejects_more_than_three_ports(monkeypatch):
    monkeypatch.setattr(main.state, "shared_secret", "test-secret")
    client = TestClient(main.app)

    res = client.post(
        "/internal/sandboxes/00000000-0000-0000-0000-000000000001/start",
        headers={"X-Atlas-Secret": "test-secret"},
        json={
            "server_uuid": "00000000-0000-0000-0000-000000000001",
            "region": "us-east",
            "volume_name": "ph-atlas-test",
            "image": "eclipse-temurin:21-jre",
            "startup": "java -jar server.jar",
            "cpu_millicores": 1000,
            "memory_mb": 2048,
            "tcp_ports": [25565, 25566, 25567, 25568],
            "timeout_seconds": 3600,
            "env": {},
        },
    )
    assert res.status_code == 422
