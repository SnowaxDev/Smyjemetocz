"""Backend tests for smyjemeto.cz iteration 3 - lifespan, rate limits, new lead fields."""
import os
import time
import pytest
import requests
from dotenv import load_dotenv
from pathlib import Path

FRONTEND_ENV = Path('/app/frontend/.env')
if FRONTEND_ENV.exists():
    load_dotenv(FRONTEND_ENV)

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL').rstrip('/')
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "admin@smyjemeto.cz"
ADMIN_PASSWORD = "SmyjeMeto2025!"


@pytest.fixture(scope="module")
def api_client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="module")
def admin_token(api_client):
    r = api_client.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}, timeout=15)
    if r.status_code != 200:
        pytest.skip(f"Admin login failed: {r.status_code} {r.text}")
    return r.json()["token"]


@pytest.fixture
def auth_headers(admin_token):
    return {"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"}


# ===== Lifespan / health =====
class TestLifespan:
    def test_health_after_lifespan(self, api_client):
        r = api_client.get(f"{API}/health", timeout=15)
        assert r.status_code == 200
        assert r.json()["status"] == "healthy"

    def test_admin_login_after_lifespan_seed(self, api_client):
        r = api_client.post(f"{API}/auth/login",
                            json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD},
                            timeout=15)
        assert r.status_code == 200, r.text
        assert "token" in r.json()


# ===== New lead fields round-trip =====
class TestNewLeadFields:
    def test_lead_new_fields_roundtrip(self, api_client, auth_headers):
        payload = {
            "name": "TEST_iter3_fields",
            "phone": "+420700333111",
            "service": "fasada",
            "city": "Trutnov",
            "consent": True,
            "address": "Hlavní 123",
            "area_size": "120 m²",
            "preferred_date": "2026-03-15",
            "preferred_time_slot": "morning",
        }
        c = api_client.post(f"{API}/lead", json=payload, timeout=15)
        assert c.status_code == 200, c.text
        lead_id = c.json()["id"]

        g = api_client.get(f"{API}/admin/leads/{lead_id}", headers=auth_headers, timeout=15)
        assert g.status_code == 200
        doc = g.json()
        assert doc["address"] == "Hlavní 123"
        assert doc["area_size"] == "120 m²"
        assert doc["preferred_date"] == "2026-03-15"
        assert doc["preferred_time_slot"] == "morning"

    def test_lead_invalid_time_slot_422(self, api_client):
        payload = {
            "name": "TEST_iter3_invalid_slot",
            "phone": "+420700333222",
            "service": "fasada",
            "consent": True,
            "preferred_time_slot": "invalid",
        }
        r = api_client.post(f"{API}/lead", json=payload, timeout=15)
        assert r.status_code == 422, r.text

    @pytest.mark.parametrize("slot", ["morning", "afternoon", "evening", "flexible"])
    def test_lead_valid_time_slots(self, api_client, slot):
        payload = {
            "name": f"TEST_iter3_slot_{slot}",
            "phone": "+420700333000",
            "service": "fasada",
            "consent": True,
            "preferred_time_slot": slot,
        }
        r = api_client.post(f"{API}/lead", json=payload, timeout=15)
        # this might 429 if rate limit hit; we accept either 200 or 429
        assert r.status_code in (200, 429), r.text


# ===== Rate limits — run LAST since they exhaust buckets =====
@pytest.mark.order(99)
class TestRateLimits:
    def test_login_rate_limit_429_within_window(self, api_client):
        """Login limit is 8/15min. Backend sits behind ingress with multiple pods,
        so requests are distributed across several `get_remote_address` IPs.
        We send enough attempts to ensure at least one bucket exceeds 8."""
        statuses = []
        for i in range(30):
            r = api_client.post(f"{API}/auth/login",
                                json={"email": ADMIN_EMAIL, "password": f"wrong_{i}"},
                                timeout=15)
            statuses.append(r.status_code)
            if r.status_code == 429:
                body = r.json()
                assert "Příliš mnoho" in body.get("detail", ""), f"Detail mismatch: {body}"
                break
        assert 429 in statuses, f"No 429 in 30 attempts. statuses={statuses}"

    def test_lead_rate_limit_429_within_hour(self, api_client):
        """Lead limit 6/hour: 7th request should 429.
        NOTE: pollutes DB with up to 6 TEST_ leads."""
        statuses = []
        for i in range(10):
            r = api_client.post(f"{API}/lead", json={
                "name": f"TEST_iter3_ratelimit_{i}",
                "phone": f"+42060033300{i % 10}",
                "service": "fasada",
                "consent": True,
            }, timeout=15)
            statuses.append(r.status_code)
            if r.status_code == 429:
                body = r.json()
                assert "Příliš mnoho" in body.get("detail", "")
                break
        assert 429 in statuses, f"No 429 in 10 lead attempts. statuses={statuses}"


# ===== Cleanup TEST_ leads created during this run =====
@pytest.fixture(scope="module", autouse=True)
def cleanup_test_leads(request, api_client):
    yield
    try:
        token_r = api_client.post(f"{API}/auth/login",
                                  json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD},
                                  timeout=15)
        if token_r.status_code != 200:
            return
        headers = {"Authorization": f"Bearer {token_r.json()['token']}"}
        # fetch all and delete TEST_iter3_*
        all_r = api_client.get(f"{API}/admin/leads?limit=500", headers=headers, timeout=20)
        if all_r.status_code == 200:
            removed = 0
            for lead in all_r.json():
                name = (lead.get("name") or "")
                if name.startswith("TEST_iter3"):
                    api_client.delete(f"{API}/admin/leads/{lead['id']}", headers=headers, timeout=10)
                    removed += 1
            print(f"\nCleaned up {removed} TEST_iter3_* leads")
    except Exception as e:
        print(f"Cleanup error: {e}")
