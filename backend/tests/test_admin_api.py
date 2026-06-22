"""Backend tests for smyjemeto.cz admin API - JWT auth, leads CRUD, portfolio CRUD, photos."""
import os
import pytest
import requests
import base64
from dotenv import load_dotenv
from pathlib import Path

FRONTEND_ENV = Path('/app/frontend/.env')
if FRONTEND_ENV.exists():
    load_dotenv(FRONTEND_ENV)

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL').rstrip('/')
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "admin@smyjemeto.cz"
ADMIN_PASSWORD = "SmyjeMeto2025!"

# Tiny valid PNG (1x1 transparent)
TINY_PNG_B64 = (
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="
)
TINY_PNG_DATA_URI = f"data:image/png;base64,{TINY_PNG_B64}"


# ===== Fixtures =====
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
    return r.json().get("token")


@pytest.fixture
def auth_headers(admin_token):
    return {"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"}


# ===== Auth =====
class TestAuth:
    def test_login_success(self, api_client):
        r = api_client.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}, timeout=15)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "token" in data and isinstance(data["token"], str) and len(data["token"]) > 20
        assert data.get("email") == ADMIN_EMAIL
        assert data.get("role") == "admin"

    def test_login_wrong_password(self, api_client):
        r = api_client.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": "wrong"}, timeout=15)
        assert r.status_code == 401, r.text

    def test_login_unknown_email(self, api_client):
        r = api_client.post(f"{API}/auth/login", json={"email": "nope@example.com", "password": "x"}, timeout=15)
        assert r.status_code == 401

    def test_me_without_token(self, api_client):
        r = api_client.get(f"{API}/auth/me", timeout=15)
        assert r.status_code == 401

    def test_me_with_token(self, api_client, auth_headers):
        r = api_client.get(f"{API}/auth/me", headers=auth_headers, timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert data.get("email") == ADMIN_EMAIL
        assert data.get("role") == "admin"

    def test_me_with_invalid_token(self, api_client):
        r = api_client.get(f"{API}/auth/me", headers={"Authorization": "Bearer invalid.token.here"}, timeout=15)
        assert r.status_code == 401


# ===== Admin Leads =====
class TestAdminLeads:
    def test_admin_leads_without_token(self, api_client):
        r = api_client.get(f"{API}/admin/leads", timeout=15)
        assert r.status_code == 401

    def test_admin_leads_with_token_returns_array(self, api_client, auth_headers):
        # create a new lead first
        create_r = api_client.post(f"{API}/lead", json={
            "name": "TEST_admin_listing",
            "phone": "+420555111222",
            "service": "fasada",
            "consent": True,
        }, timeout=15)
        assert create_r.status_code == 200
        lead_id = create_r.json()["id"]

        r = api_client.get(f"{API}/admin/leads", headers=auth_headers, timeout=15)
        assert r.status_code == 200
        leads = r.json()
        assert isinstance(leads, list)
        ids = [l.get("id") for l in leads]
        assert lead_id in ids
        # no _id field
        for l in leads[:5]:
            assert "_id" not in l

    def test_admin_leads_filter_by_status_new(self, api_client, auth_headers):
        r = api_client.get(f"{API}/admin/leads?status=new", headers=auth_headers, timeout=15)
        assert r.status_code == 200
        leads = r.json()
        assert isinstance(leads, list)
        for l in leads:
            assert l.get("status") == "new"

    def test_admin_leads_search_by_phone_substring(self, api_client, auth_headers):
        # create lead with unique phone substring
        api_client.post(f"{API}/lead", json={
            "name": "TEST_search_q",
            "phone": "+420987654321",
            "service": "dlazba",
            "consent": True,
        }, timeout=15)
        r = api_client.get(f"{API}/admin/leads?q=987654", headers=auth_headers, timeout=15)
        assert r.status_code == 200
        leads = r.json()
        assert len(leads) >= 1
        assert any("987654" in (l.get("phone") or "") for l in leads)

    def test_admin_leads_stats(self, api_client, auth_headers):
        r = api_client.get(f"{API}/admin/leads/stats", headers=auth_headers, timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert "total" in data and isinstance(data["total"], int)
        assert "by_status" in data and isinstance(data["by_status"], dict)
        assert "last_30_days" in data and isinstance(data["last_30_days"], int)

    def test_admin_lead_get_detail_and_404(self, api_client, auth_headers):
        # create
        c = api_client.post(f"{API}/lead", json={
            "name": "TEST_detail",
            "phone": "+420555000111",
            "service": "strecha",
            "message": "detail test",
            "consent": True,
        }, timeout=15)
        lead_id = c.json()["id"]

        r = api_client.get(f"{API}/admin/leads/{lead_id}", headers=auth_headers, timeout=15)
        assert r.status_code == 200
        doc = r.json()
        assert doc["id"] == lead_id
        assert doc["phone"] == "+420555000111"
        assert doc["service"] == "strecha"

        # 404
        r2 = api_client.get(f"{API}/admin/leads/nonexistent-id-xyz", headers=auth_headers, timeout=15)
        assert r2.status_code == 404

    def test_admin_lead_patch_updates(self, api_client, auth_headers):
        c = api_client.post(f"{API}/lead", json={
            "name": "TEST_patch",
            "phone": "+420555000222",
            "service": "terasa",
            "consent": True,
        }, timeout=15)
        lead_id = c.json()["id"]

        r = api_client.patch(f"{API}/admin/leads/{lead_id}",
                              headers=auth_headers,
                              json={"status": "contacted", "notes": "test note"},
                              timeout=15)
        assert r.status_code == 200, r.text
        doc = r.json()
        assert doc["status"] == "contacted"
        assert doc["notes"] == "test note"

        # verify persistence
        g = api_client.get(f"{API}/admin/leads/{lead_id}", headers=auth_headers, timeout=15)
        assert g.status_code == 200
        assert g.json()["status"] == "contacted"
        assert g.json()["notes"] == "test note"

    def test_admin_lead_delete_then_404(self, api_client, auth_headers):
        c = api_client.post(f"{API}/lead", json={
            "name": "TEST_delete",
            "phone": "+420555000333",
            "service": "cesta",
            "consent": True,
        }, timeout=15)
        lead_id = c.json()["id"]

        d = api_client.delete(f"{API}/admin/leads/{lead_id}", headers=auth_headers, timeout=15)
        assert d.status_code == 200
        assert d.json().get("deleted") is True

        d2 = api_client.delete(f"{API}/admin/leads/{lead_id}", headers=auth_headers, timeout=15)
        assert d2.status_code == 404

        g = api_client.get(f"{API}/admin/leads/{lead_id}", headers=auth_headers, timeout=15)
        assert g.status_code == 404


# ===== Photos on /api/lead =====
class TestLeadPhotos:
    def test_lead_with_photos_persists(self, api_client, auth_headers):
        c = api_client.post(f"{API}/lead", json={
            "name": "TEST_photos",
            "phone": "+420555777999",
            "service": "fasada",
            "consent": True,
            "photos": [TINY_PNG_DATA_URI, TINY_PNG_DATA_URI],
        }, timeout=20)
        assert c.status_code == 200
        lead_id = c.json()["id"]

        g = api_client.get(f"{API}/admin/leads/{lead_id}", headers=auth_headers, timeout=15)
        assert g.status_code == 200
        doc = g.json()
        assert isinstance(doc.get("photos"), list)
        assert len(doc["photos"]) == 2

    def test_lead_with_more_than_5_photos_caps_at_5(self, api_client, auth_headers):
        photos = [TINY_PNG_DATA_URI] * 8
        c = api_client.post(f"{API}/lead", json={
            "name": "TEST_photos_cap",
            "phone": "+420555888000",
            "service": "fasada",
            "consent": True,
            "photos": photos,
        }, timeout=20)
        assert c.status_code == 200
        lead_id = c.json()["id"]

        g = api_client.get(f"{API}/admin/leads/{lead_id}", headers=auth_headers, timeout=15)
        assert g.status_code == 200
        assert len(g.json()["photos"]) == 5


# ===== Portfolio =====
class TestPortfolio:
    def test_admin_portfolio_without_token_returns_401(self, api_client):
        r = api_client.post(f"{API}/admin/portfolio", json={
            "title": "x", "location": "y", "category": "fasada",
            "before": TINY_PNG_DATA_URI, "after": TINY_PNG_DATA_URI,
        }, timeout=15)
        assert r.status_code == 401

    def test_portfolio_create_and_public_list_and_delete(self, api_client, auth_headers):
        # create
        c = api_client.post(f"{API}/admin/portfolio", headers=auth_headers, json={
            "title": "TEST_portfolio Item",
            "location": "Trutnov",
            "category": "fasada",
            "before": TINY_PNG_DATA_URI,
            "after": TINY_PNG_DATA_URI,
        }, timeout=20)
        assert c.status_code == 200, c.text
        item = c.json()
        assert "id" in item
        item_id = item["id"]
        assert item["title"] == "TEST_portfolio Item"
        assert item["category"] == "fasada"

        # public list (no auth)
        pub = api_client.get(f"{API}/portfolio", timeout=15)
        assert pub.status_code == 200
        items = pub.json()
        assert isinstance(items, list)
        ids = [i.get("id") for i in items]
        assert item_id in ids
        for i in items[:5]:
            assert "_id" not in i

        # delete
        d = api_client.delete(f"{API}/admin/portfolio/{item_id}", headers=auth_headers, timeout=15)
        assert d.status_code == 200
        # double-delete -> 404
        d2 = api_client.delete(f"{API}/admin/portfolio/{item_id}", headers=auth_headers, timeout=15)
        assert d2.status_code == 404
