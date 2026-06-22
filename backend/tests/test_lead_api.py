"""Backend tests for smyjemeto.cz API - health, lead creation, validation, honeypot."""
import os
import pytest
import requests
from dotenv import load_dotenv
from pathlib import Path

# Load frontend .env to get REACT_APP_BACKEND_URL
FRONTEND_ENV = Path('/app/frontend/.env')
if FRONTEND_ENV.exists():
    load_dotenv(FRONTEND_ENV)

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL').rstrip('/')
API = f"{BASE_URL}/api"


@pytest.fixture
def api_client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# ===== Health & root =====
class TestHealth:
    def test_health_returns_healthy(self, api_client):
        r = api_client.get(f"{API}/health", timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert data.get("status") == "healthy"

    def test_root_returns_service(self, api_client):
        r = api_client.get(f"{API}/", timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert data.get("service") == "smyjemeto.cz"
        assert data.get("status") == "ok"


# ===== Lead creation (POST /api/lead) =====
class TestLeadCreate:
    def test_create_lead_valid_returns_200_and_persists(self, api_client):
        payload = {
            "name": "TEST_Pytest User",
            "phone": "+420777111222",
            "email": "test_pytest@example.com",
            "service": "fasada",
            "city": "Praha",
            "message": "TEST_Pytest valid lead",
            "consent": True,
        }
        r = api_client.post(f"{API}/lead", json=payload, timeout=15)
        assert r.status_code == 200, f"Expected 200 got {r.status_code}: {r.text}"
        data = r.json()
        assert "id" in data and isinstance(data["id"], str) and len(data["id"]) > 0
        assert "created_at" in data
        lead_id = data["id"]

        # Verify via /api/leads
        list_r = api_client.get(f"{API}/leads", timeout=15)
        assert list_r.status_code == 200
        leads = list_r.json()
        found = next((l for l in leads if l.get("id") == lead_id), None)
        assert found is not None, "Lead not persisted"
        assert found["phone"] == payload["phone"]
        assert found["service"] == payload["service"]
        assert found["consent"] is True

    def test_create_lead_without_consent_returns_400(self, api_client):
        payload = {
            "phone": "+420777999888",
            "service": "fasada",
            "consent": False,
        }
        r = api_client.post(f"{API}/lead", json=payload, timeout=15)
        assert r.status_code == 400, f"Expected 400 got {r.status_code}: {r.text}"

    def test_create_lead_missing_phone_returns_422(self, api_client):
        payload = {
            "service": "fasada",
            "consent": True,
        }
        r = api_client.post(f"{API}/lead", json=payload, timeout=15)
        assert r.status_code == 422, f"Expected 422 got {r.status_code}: {r.text}"

    def test_create_lead_invalid_service_returns_422(self, api_client):
        payload = {
            "phone": "+420777000111",
            "service": "INVALID_SERVICE",
            "consent": True,
        }
        r = api_client.post(f"{API}/lead", json=payload, timeout=15)
        assert r.status_code == 422, f"Expected 422 got {r.status_code}: {r.text}"

    def test_create_lead_honeypot_silent_accept_no_persist(self, api_client):
        # count leads before
        before_r = api_client.get(f"{API}/leads?limit=200", timeout=15)
        assert before_r.status_code == 200
        before_count = len(before_r.json())

        payload = {
            "name": "TEST_Bot",
            "phone": "+420700000000",
            "service": "fasada",
            "consent": True,
            "website": "spam-bot-content",
        }
        r = api_client.post(f"{API}/lead", json=payload, timeout=15)
        assert r.status_code == 200
        data = r.json()
        bot_id = data.get("id")
        assert bot_id  # has id but should not persist

        after_r = api_client.get(f"{API}/leads?limit=200", timeout=15)
        after_count = len(after_r.json())
        assert after_count == before_count, (
            f"Honeypot lead leaked into DB: before={before_count} after={after_count}"
        )
        # confirm bot_id not in DB
        ids = [l.get("id") for l in after_r.json()]
        assert bot_id not in ids

    @pytest.mark.parametrize("service", [
        "fasada", "dlazba", "strecha", "terasa", "cesta", "ploty", "jine"
    ])
    def test_create_lead_all_service_enums(self, api_client, service):
        payload = {
            "name": f"TEST_enum_{service}",
            "phone": "+420700111222",
            "service": service,
            "consent": True,
        }
        r = api_client.post(f"{API}/lead", json=payload, timeout=15)
        assert r.status_code == 200, f"service={service} failed: {r.status_code} {r.text}"
        assert r.json().get("id")


# ===== Leads listing =====
class TestLeadsListing:
    def test_leads_sorted_desc(self, api_client):
        # Create two leads with small gap
        import time
        a = api_client.post(f"{API}/lead", json={
            "name": "TEST_sortA", "phone": "+420700111000",
            "service": "fasada", "consent": True,
        }, timeout=15)
        time.sleep(0.5)
        b = api_client.post(f"{API}/lead", json={
            "name": "TEST_sortB", "phone": "+420700111001",
            "service": "dlazba", "consent": True,
        }, timeout=15)
        assert a.status_code == 200 and b.status_code == 200
        id_a, id_b = a.json()["id"], b.json()["id"]

        r = api_client.get(f"{API}/leads?limit=50", timeout=15)
        assert r.status_code == 200
        leads = r.json()
        # find positions
        positions = {l["id"]: i for i, l in enumerate(leads)}
        assert id_b in positions and id_a in positions
        assert positions[id_b] < positions[id_a], "Newer lead should appear before older"
        # ensure no _id mongo field
        for l in leads[:5]:
            assert "_id" not in l
