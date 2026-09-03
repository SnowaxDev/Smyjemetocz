"""
End-to-end API tests for the smyjemeto.cz backend.

Self-contained: runs the real FastAPI app against an in-memory Mongo
(mongomock-motor) via TestClient — no live server or database needed.

    pip install fastapi pydantic bcrypt PyJWT resend slowapi python-dotenv \
                httpx pytest mongomock-motor
    pytest backend/tests/test_e2e_api.py -v

Covers the customer side (lead submission as the frontend wizard sends it,
validation, anti-spam) and the owner/admin side (auth, lead management,
portfolio), plus security and rate limiting.
"""
import os
import sys
import time
from datetime import datetime, timezone, timedelta

import pytest

# ---- Env must be set before importing the app (it reads os.environ at import) ----
os.environ.setdefault("MONGO_URL", "mongodb://localhost:27017")
os.environ.setdefault("DB_NAME", "smyje_test")
os.environ.setdefault("JWT_SECRET", "test-secret-key-please-change")
os.environ.setdefault("ADMIN_EMAIL", "admin@smyjemeto.cz")
os.environ.setdefault("ADMIN_PASSWORD", "test-admin-pass")
os.environ.setdefault("RESEND_API_KEY", "")  # disables outbound e-mail
os.environ.setdefault("CORS_ORIGINS", "https://smyjemeto.vercel.app")

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))  # backend/

import jwt  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from mongomock_motor import AsyncMongoMockClient  # noqa: E402

import server  # noqa: E402

ADMIN_EMAIL = os.environ["ADMIN_EMAIL"]
ADMIN_PASSWORD = os.environ["ADMIN_PASSWORD"]


def now_ms():
    return int(time.time() * 1000)


@pytest.fixture(scope="module")
def client():
    # Swap the real Motor client/db for an in-memory mock before lifespan runs.
    mock = AsyncMongoMockClient()
    server.client = mock
    server.db = mock[os.environ["DB_NAME"]]
    server.limiter.enabled = False  # rate limiting tested separately
    with TestClient(server.app) as c:
        yield c


@pytest.fixture(scope="module")
def admin_token(client):
    r = client.post("/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, r.text
    return r.json()["token"]


def auth(token):
    return {"Authorization": f"Bearer {token}"}


# A full payload exactly like the frontend wizard sends it.
def wizard_payload(**over):
    base = {
        "name": "Jan Novák",
        "phone": "+420777123456",
        "email": "jan@example.cz",
        "service": "fasada",
        "city": "Dvůr Králové nad Labem",
        "address": "Hlavní 123",
        "area_size": "120 m²",
        "preferred_date": "2026-07-15",
        "preferred_time_slot": "morning",
        "message": "Zarostlá fasáda na severní straně.",
        "photos": [],
        "consent": True,
        "website": "",
        "started_at": now_ms() - 30000,  # filled 30s ago → human
    }
    base.update(over)
    return base


def count_leads(client, token):
    r = client.get("/api/admin/leads", params={"limit": 500}, headers=auth(token))
    assert r.status_code == 200
    return r.json()["total"]


# ============================================================
#  Health / root
# ============================================================
class TestHealth:
    def test_health(self, client):
        r = client.get("/api/health")
        assert r.status_code == 200 and r.json()["status"] == "healthy"

    def test_api_root(self, client):
        r = client.get("/api/")
        assert r.status_code == 200
        assert r.json() == {"service": "smyjemeto.cz", "status": "ok"}

    def test_app_root(self, client):
        r = client.get("/")
        assert r.status_code == 200 and r.json()["status"] == "ok"


# ============================================================
#  CUSTOMER SIDE — lead submission (as the website visitor)
# ============================================================
class TestCustomerLead:
    def test_full_wizard_lead_persists(self, client, admin_token):
        r = client.post("/api/lead", json=wizard_payload())
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["id"] and body["status"] == "ok"
        lead_id = body["id"]

        # Owner can see it with every field intact.
        got = client.get(f"/api/admin/leads/{lead_id}", headers=auth(admin_token))
        assert got.status_code == 200
        lead = got.json()
        assert lead["phone"] == "+420777123456"
        assert lead["service"] == "fasada"
        assert lead["preferred_time_slot"] == "morning"
        assert lead["area_size"] == "120 m²"
        assert lead["status"] == "new"
        assert lead["consent"] is True

    def test_minimal_lead_required_set(self, client):
        # name, phone, service, city, address, consent are all required
        r = client.post("/api/lead", json={
            "name": "Jan", "phone": "+420600000001", "service": "strecha",
            "city": "Trutnov", "address": "Hlavní 1", "consent": True,
        })
        assert r.status_code == 200, r.text

    def test_missing_phone_422(self, client):
        r = client.post("/api/lead", json={"service": "fasada", "consent": True})
        assert r.status_code == 422

    def test_invalid_service_422(self, client):
        r = client.post("/api/lead", json={"phone": "+420600000002", "service": "nope", "consent": True})
        assert r.status_code == 422

    def test_no_consent_400(self, client):
        r = client.post("/api/lead", json={"phone": "+420600000003", "service": "fasada", "consent": False})
        assert r.status_code == 400

    def test_missing_name_400(self, client):
        r = client.post("/api/lead", json={"phone": "+420600000021", "service": "fasada",
                        "city": "Praha", "address": "Hlavní 1", "consent": True})
        assert r.status_code == 400

    def test_missing_city_400(self, client):
        r = client.post("/api/lead", json={"name": "X", "phone": "+420600000022", "service": "fasada",
                        "address": "Hlavní 1", "consent": True})
        assert r.status_code == 400

    def test_missing_address_400(self, client):
        r = client.post("/api/lead", json={"name": "X", "phone": "+420600000023", "service": "fasada",
                        "city": "Praha", "consent": True})
        assert r.status_code == 400

    @pytest.mark.parametrize("service", ["fasada", "dlazba", "strecha", "terasa", "cesta", "ploty", "jine"])
    def test_all_services_accepted(self, client, service):
        r = client.post("/api/lead", json={"name": "Enum", "phone": "+420600000010", "service": service,
                        "city": "Praha", "address": "Hlavní 1", "consent": True})
        assert r.status_code == 200, f"{service}: {r.text}"

    def test_honeypot_silently_dropped(self, client, admin_token):
        before = count_leads(client, admin_token)
        r = client.post("/api/lead", json=wizard_payload(website="http://spam.example", phone="+420699999999"))
        assert r.status_code == 200  # looks fine to the bot
        assert count_leads(client, admin_token) == before  # but not stored

    def test_timing_trap_drops_instant_submit(self, client, admin_token):
        before = count_leads(client, admin_token)
        # started_at = now → filled in <2.5s → treated as bot
        r = client.post("/api/lead", json=wizard_payload(started_at=now_ms(), phone="+420688888888"))
        assert r.status_code == 200
        assert count_leads(client, admin_token) == before

    def test_invalid_email_dropped_but_lead_saved(self, client, admin_token):
        r = client.post("/api/lead", json=wizard_payload(email="not-an-email", phone="+420611111111"))
        assert r.status_code == 200
        lead = client.get(f"/api/admin/leads/{r.json()['id']}", headers=auth(admin_token)).json()
        assert lead["email"] is None  # bad address dropped, lead still kept

    def test_oversized_photo_rejected(self, client, admin_token):
        big = "x" * 4_600_000  # over the 4.5MB per-photo cap
        small = "data:image/jpeg;base64,AAAA"
        r = client.post("/api/lead", json=wizard_payload(photos=[big, small], phone="+420622222222"))
        assert r.status_code == 200
        lead = client.get(f"/api/admin/leads/{r.json()['id']}", headers=auth(admin_token)).json()
        assert lead["photos"] == [small]  # big one stripped, small kept

    def test_public_portfolio_is_list(self, client):
        r = client.get("/api/portfolio")
        assert r.status_code == 200 and isinstance(r.json(), list)


# ============================================================
#  OWNER SIDE — auth (as the business owner / admin)
# ============================================================
class TestAdminAuth:
    def test_login_wrong_password_401(self, client):
        r = client.post("/api/auth/login", json={"email": ADMIN_EMAIL, "password": "wrong"})
        assert r.status_code == 401

    def test_login_unknown_user_401(self, client):
        r = client.post("/api/auth/login", json={"email": "ghost@x.cz", "password": "x"})
        assert r.status_code == 401

    def test_login_ok_returns_token(self, client):
        r = client.post("/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
        assert r.status_code == 200
        assert r.json()["token"] and r.json()["role"] == "admin"

    def test_me_with_token(self, client, admin_token):
        r = client.get("/api/auth/me", headers=auth(admin_token))
        assert r.status_code == 200 and r.json()["email"] == ADMIN_EMAIL

    def test_protected_without_token_401(self, client):
        assert client.get("/api/admin/leads").status_code == 401

    def test_protected_with_bad_scheme_401(self, client):
        r = client.get("/api/admin/leads", headers={"Authorization": "Token abc"})
        assert r.status_code == 401


# ============================================================
#  OWNER SIDE — lead management
# ============================================================
class TestAdminLeadManagement:
    def test_list_and_sorted_desc(self, client, admin_token):
        a = client.post("/api/lead", json=wizard_payload(phone="+420633000001", message="OLDER")).json()["id"]
        time.sleep(0.02)
        b = client.post("/api/lead", json=wizard_payload(phone="+420633000002", message="NEWER")).json()["id"]
        rows = client.get("/api/admin/leads", params={"limit": 500}, headers=auth(admin_token)).json()["leads"]
        pos = {l["id"]: i for i, l in enumerate(rows)}
        assert pos[b] < pos[a]  # newest first
        assert all("_id" not in l for l in rows)  # mongo _id stripped

    def test_filter_by_status(self, client, admin_token):
        rows = client.get("/api/admin/leads", params={"status": "new"}, headers=auth(admin_token)).json()["leads"]
        assert all(l["status"] == "new" for l in rows)

    def test_search_by_phone(self, client, admin_token):
        client.post("/api/lead", json=wizard_payload(phone="+420644UNIQUE7", name="Searchable"))
        body = client.get("/api/admin/leads", params={"q": "644UNIQUE7"}, headers=auth(admin_token)).json()
        assert body["total"] >= 1 and any("644UNIQUE7" in l["phone"] for l in body["leads"])

    def test_stats(self, client, admin_token):
        r = client.get("/api/admin/leads/stats", headers=auth(admin_token))
        assert r.status_code == 200
        data = r.json()
        for key in ("total", "by_status", "by_service", "by_city", "last_7_days",
                    "last_30_days", "this_month", "conversion_rate", "daily"):
            assert key in data, f"missing {key}"
        assert data["total"] >= 1
        assert isinstance(data["by_service"], dict) and isinstance(data["by_city"], list)
        assert len(data["daily"]) == 30
        assert all("date" in d and "count" in d for d in data["daily"])
        assert data["last_7_days"] <= data["last_30_days"] <= data["total"]

    def test_update_status_and_notes(self, client, admin_token):
        lead_id = client.post("/api/lead", json=wizard_payload(phone="+420655000001")).json()["id"]
        r = client.patch(f"/api/admin/leads/{lead_id}",
                         json={"status": "contacted", "notes": "Zavoláno, domluveno na pátek."},
                         headers=auth(admin_token))
        assert r.status_code == 200
        assert r.json()["status"] == "contacted"
        assert r.json()["notes"].startswith("Zavoláno")

    def test_update_invalid_status_422(self, client, admin_token):
        lead_id = client.post("/api/lead", json=wizard_payload(phone="+420655000002")).json()["id"]
        r = client.patch(f"/api/admin/leads/{lead_id}", json={"status": "bogus"}, headers=auth(admin_token))
        assert r.status_code == 422

    def test_update_missing_lead_404(self, client, admin_token):
        r = client.patch("/api/admin/leads/does-not-exist", json={"status": "done"}, headers=auth(admin_token))
        assert r.status_code == 404

    def test_delete_lead(self, client, admin_token):
        lead_id = client.post("/api/lead", json=wizard_payload(phone="+420666000001")).json()["id"]
        assert client.delete(f"/api/admin/leads/{lead_id}", headers=auth(admin_token)).status_code == 200
        assert client.get(f"/api/admin/leads/{lead_id}", headers=auth(admin_token)).status_code == 404

    def test_delete_missing_404(self, client, admin_token):
        assert client.delete("/api/admin/leads/nope", headers=auth(admin_token)).status_code == 404

    def test_admin_create_client(self, client, admin_token):
        r = client.post("/api/admin/leads", json={
            "name": "Ručně Klient", "phone": "+420700123123", "email": "rk@example.cz",
            "service": "dlazba", "city": "Trutnov", "address": "Nádražní 5", "status": "contacted",
        }, headers=auth(admin_token))
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["name"] == "Ručně Klient" and body["source"] == "manual"
        assert body["status"] == "contacted" and body["consent"] is True
        # shows up in the list
        rows = client.get("/api/admin/leads", params={"limit": 500}, headers=auth(admin_token)).json()["leads"]
        assert any(l["id"] == body["id"] for l in rows)

    def test_admin_create_requires_auth(self, client):
        r = client.post("/api/admin/leads", json={"name": "X", "phone": "+420700000000", "service": "jine"})
        assert r.status_code == 401

    def test_admin_create_missing_name_422(self, client, admin_token):
        r = client.post("/api/admin/leads", json={"phone": "+420700000000", "service": "jine"}, headers=auth(admin_token))
        assert r.status_code == 422

    def test_edit_client_fields(self, client, admin_token):
        lead_id = client.post("/api/lead", json=wizard_payload(phone="+420700900900")).json()["id"]
        r = client.patch(f"/api/admin/leads/{lead_id}", json={
            "name": "Nové Jméno", "phone": "+420111222333", "email": "nove@example.cz",
            "service": "strecha", "city": "Náchod", "address": "Zámecká 9",
        }, headers=auth(admin_token))
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["name"] == "Nové Jméno" and d["phone"] == "+420111222333"
        assert d["email"] == "nove@example.cz" and d["service"] == "strecha"
        assert d["city"] == "Náchod" and d["address"] == "Zámecká 9"

    def test_stats_days_param(self, client, admin_token):
        r = client.get("/api/admin/leads/stats", params={"days": 90}, headers=auth(admin_token))
        assert r.status_code == 200
        assert len(r.json()["daily"]) == 90

    def test_stats_daily_has_status_breakdown(self, client, admin_token):
        r = client.get("/api/admin/leads/stats", params={"days": 7}, headers=auth(admin_token)).json()
        assert len(r["daily"]) == 7 and "revenue" in r
        assert set(r["daily"][0]) >= {"date", "count", "new", "contacted", "scheduled", "done", "rejected", "archived"}

    def test_stats_days_out_of_range_422(self, client, admin_token):
        # days is bounded 7..365
        assert client.get("/api/admin/leads/stats", params={"days": 5}, headers=auth(admin_token)).status_code == 422
        assert client.get("/api/admin/leads/stats", params={"days": 400}, headers=auth(admin_token)).status_code == 422

    def test_final_price_counts_into_revenue(self, client, admin_token):
        before = client.get("/api/admin/leads/stats", headers=auth(admin_token)).json().get("revenue", 0)
        lead_id = client.post("/api/lead", json=wizard_payload(phone="+420715000001")).json()["id"]
        # a price on a non-done lead must NOT count
        client.patch(f"/api/admin/leads/{lead_id}", json={"final_price": 4200}, headers=auth(admin_token))
        mid = client.get("/api/admin/leads/stats", headers=auth(admin_token)).json()["revenue"]
        assert mid == before
        # once completed, it counts
        client.patch(f"/api/admin/leads/{lead_id}", json={"status": "done"}, headers=auth(admin_token))
        after = client.get("/api/admin/leads/stats", headers=auth(admin_token)).json()["revenue"]
        assert after == before + 4200

    def test_estimated_price_fallback_in_revenue(self, client, admin_token):
        before = client.get("/api/admin/leads/stats", headers=auth(admin_token)).json()["revenue"]
        lead_id = client.post("/api/lead", json=wizard_payload(phone="+420715000002")).json()["id"]
        client.patch(f"/api/admin/leads/{lead_id}", json={"estimated_price": 1500, "status": "done"}, headers=auth(admin_token))
        after = client.get("/api/admin/leads/stats", headers=auth(admin_token)).json()["revenue"]
        assert after == before + 1500  # falls back to estimate when no final price

    def test_negative_price_422(self, client, admin_token):
        lead_id = client.post("/api/lead", json=wizard_payload(phone="+420715000003")).json()["id"]
        assert client.patch(f"/api/admin/leads/{lead_id}", json={"final_price": -5}, headers=auth(admin_token)).status_code == 422

    def test_list_pagination_shape(self, client, admin_token):
        body = client.get("/api/admin/leads", params={"skip": 0, "limit": 2}, headers=auth(admin_token)).json()
        assert set(body) >= {"leads", "total", "skip", "limit"}
        assert len(body["leads"]) <= 2 and isinstance(body["total"], int)

    def test_list_date_range_future_empty(self, client, admin_token):
        body = client.get("/api/admin/leads", params={"date_from": "2999-01-01"}, headers=auth(admin_token)).json()
        assert body["total"] == 0 and body["leads"] == []

    def test_get_single_lead_ok(self, client, admin_token):
        lead_id = client.post("/api/lead", json=wizard_payload(phone="+420700111222", name="Detail Test")).json()["id"]
        r = client.get(f"/api/admin/leads/{lead_id}", headers=auth(admin_token))
        assert r.status_code == 200, r.text
        assert r.json()["id"] == lead_id and r.json()["name"] == "Detail Test"

    def test_get_single_lead_requires_auth(self, client):
        assert client.get("/api/admin/leads/anything").status_code == 401

    def test_update_empty_body_400(self, client, admin_token):
        lead_id = client.post("/api/lead", json=wizard_payload(phone="+420700333444")).json()["id"]
        r = client.patch(f"/api/admin/leads/{lead_id}", json={}, headers=auth(admin_token))
        assert r.status_code == 400


# ============================================================
#  OWNER SIDE — portfolio (before/after gallery)
# ============================================================
class TestAdminPortfolio:
    def test_create_then_visible_publicly_then_delete(self, client, admin_token):
        payload = {
            "title": "Fasáda RD",
            "location": "Dvůr Králové n. L.",
            "category": "fasada",
            "before": "data:image/jpeg;base64,QkVGT1JF",
            "after": "data:image/jpeg;base64,QUZURVI=",
        }
        r = client.post("/api/admin/portfolio", json=payload, headers=auth(admin_token))
        assert r.status_code == 200, r.text
        item_id = r.json()["id"]

        pub = client.get("/api/portfolio").json()
        assert any(it["id"] == item_id for it in pub)

        assert client.delete(f"/api/admin/portfolio/{item_id}", headers=auth(admin_token)).status_code == 200
        pub2 = client.get("/api/portfolio").json()
        assert not any(it["id"] == item_id for it in pub2)

    def test_create_requires_auth(self, client):
        r = client.post("/api/admin/portfolio", json={"title": "x", "location": "y",
                        "category": "fasada", "before": "a", "after": "b"})
        assert r.status_code == 401

    def test_create_with_description_and_work_date(self, client, admin_token):
        payload = {
            "title": "Střecha", "location": "Trutnov", "category": "strecha",
            "before": "data:image/jpeg;base64,QQ==", "after": "data:image/jpeg;base64,Qg==",
            "description": "Odstranění mechu, tlaková voda, impregnace.",
            "work_date": "2026-05-12",
        }
        r = client.post("/api/admin/portfolio", json=payload, headers=auth(admin_token))
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["description"] == payload["description"]
        assert body["work_date"] == "2026-05-12"
        pub = next(i for i in client.get("/api/portfolio").json() if i["id"] == body["id"])
        assert pub["description"] == payload["description"] and pub["work_date"] == "2026-05-12"

    def test_create_without_description_or_date_defaults_none(self, client, admin_token):
        payload = {"title": "Plot", "location": "Náchod", "category": "ploty",
                   "before": "data:image/jpeg;base64,QQ==", "after": "data:image/jpeg;base64,Qg=="}
        r = client.post("/api/admin/portfolio", json=payload, headers=auth(admin_token))
        assert r.status_code == 200
        assert r.json()["description"] is None and r.json()["work_date"] is None

    def test_update_metadata(self, client, admin_token):
        created = client.post("/api/admin/portfolio", json={
            "title": "Dlažba", "location": "Jaroměř", "category": "dlazba",
            "before": "data:image/jpeg;base64,QQ==", "after": "data:image/jpeg;base64,Qg==",
        }, headers=auth(admin_token)).json()
        r = client.patch(f"/api/admin/portfolio/{created['id']}", json={
            "description": "Dosypání spár.", "work_date": "2026-06-01",
        }, headers=auth(admin_token))
        assert r.status_code == 200, r.text
        assert r.json()["description"] == "Dosypání spár."
        assert r.json()["work_date"] == "2026-06-01"
        # Photos and title untouched.
        assert r.json()["title"] == "Dlažba"
        assert r.json()["before"] == "data:image/jpeg;base64,QQ=="

    def test_update_requires_auth(self, client, admin_token):
        created = client.post("/api/admin/portfolio", json={
            "title": "X", "location": "Y", "category": "cesta",
            "before": "data:image/jpeg;base64,QQ==", "after": "data:image/jpeg;base64,Qg==",
        }, headers=auth(admin_token)).json()
        r = client.patch(f"/api/admin/portfolio/{created['id']}", json={"description": "hack"})
        assert r.status_code == 401

    def test_update_missing_item_404(self, client, admin_token):
        r = client.patch("/api/admin/portfolio/does-not-exist", json={"description": "x"}, headers=auth(admin_token))
        assert r.status_code == 404

    def test_update_no_fields_400(self, client, admin_token):
        created = client.post("/api/admin/portfolio", json={
            "title": "X2", "location": "Y2", "category": "cesta",
            "before": "data:image/jpeg;base64,QQ==", "after": "data:image/jpeg;base64,Qg==",
        }, headers=auth(admin_token)).json()
        r = client.patch(f"/api/admin/portfolio/{created['id']}", json={}, headers=auth(admin_token))
        assert r.status_code == 400

    def test_create_invalid_category_422(self, client, admin_token):
        r = client.post("/api/admin/portfolio", json={"title": "x", "location": "y",
                        "category": "spaceship", "before": "a", "after": "b"}, headers=auth(admin_token))
        assert r.status_code == 422

    def test_create_with_gallery_photos(self, client, admin_token):
        gallery = ["data:image/jpeg;base64,R0lG", "data:image/jpeg;base64,SGVsbG8="]
        r = client.post("/api/admin/portfolio", json={
            "title": "Terasa", "location": "Jičín", "category": "terasa",
            "before": "data:image/jpeg;base64,QQ==", "after": "data:image/jpeg;base64,Qg==",
            "photos": gallery,
        }, headers=auth(admin_token))
        assert r.status_code == 200, r.text
        assert r.json()["photos"] == gallery
        pub = next(i for i in client.get("/api/portfolio").json() if i["id"] == r.json()["id"])
        assert pub["photos"] == gallery

    def test_create_without_gallery_defaults_empty(self, client, admin_token):
        r = client.post("/api/admin/portfolio", json={
            "title": "Bez galerie", "location": "Hořice", "category": "fasada",
            "before": "data:image/jpeg;base64,QQ==", "after": "data:image/jpeg;base64,Qg==",
        }, headers=auth(admin_token))
        assert r.status_code == 200
        assert r.json()["photos"] == []

    def test_update_gallery_photos(self, client, admin_token):
        created = client.post("/api/admin/portfolio", json={
            "title": "Cesta", "location": "Vrchlabí", "category": "cesta",
            "before": "data:image/jpeg;base64,QQ==", "after": "data:image/jpeg;base64,Qg==",
        }, headers=auth(admin_token)).json()
        assert created["photos"] == []
        new = ["data:image/jpeg;base64,Zm9v", "data:image/jpeg;base64,YmFy"]
        r = client.patch(f"/api/admin/portfolio/{created['id']}", json={"photos": new}, headers=auth(admin_token))
        assert r.status_code == 200, r.text
        assert r.json()["photos"] == new
        # clearing works too
        r2 = client.patch(f"/api/admin/portfolio/{created['id']}", json={"photos": []}, headers=auth(admin_token))
        assert r2.status_code == 200 and r2.json()["photos"] == []

    def test_gallery_drops_oversized_photo(self, client, admin_token):
        big = "x" * 4_600_000  # over MAX_PHOTO_BYTES
        ok = "data:image/jpeg;base64,b2s="
        r = client.post("/api/admin/portfolio", json={
            "title": "Velká", "location": "Semily", "category": "strecha",
            "before": "data:image/jpeg;base64,QQ==", "after": "data:image/jpeg;base64,Qg==",
            "photos": [ok, big],
        }, headers=auth(admin_token))
        assert r.status_code == 200, r.text
        assert r.json()["photos"] == [ok]  # oversized one dropped

    def test_public_single_item_ok(self, client, admin_token):
        created = client.post("/api/admin/portfolio", json={
            "title": "Detail zakázky", "location": "Nová Paka", "category": "dlazba",
            "before": "data:image/jpeg;base64,QQ==", "after": "data:image/jpeg;base64,Qg==",
            "photos": ["data:image/jpeg;base64,Zm90bw=="],
        }, headers=auth(admin_token)).json()
        r = client.get(f"/api/portfolio/{created['id']}")  # public, no auth
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["id"] == created["id"] and body["title"] == "Detail zakázky"
        assert body["photos"] == ["data:image/jpeg;base64,Zm90bw=="]

    def test_public_single_item_404(self, client):
        assert client.get("/api/portfolio/does-not-exist").status_code == 404


# ============================================================
#  OWNER SIDE — CRM clients
# ============================================================
class TestAdminClients:
    def _clients(self, client, token, **params):
        return client.get("/api/admin/clients", params=params, headers=auth(token)).json()

    def test_lead_auto_captures_client(self, client, admin_token):
        client.post("/api/lead", json=wizard_payload(phone="+420601234567", name="Auto Klient", email="auto@x.cz"))
        rows = self._clients(client, admin_token, q="601234567")
        assert any(c["name"] == "Auto Klient" and c["bookings_count"] >= 1 for c in rows)

    def test_client_matches_same_number_different_format(self, client, admin_token):
        # same 9-digit tail written two ways (no e-mail) -> one client, two bookings
        client.post("/api/lead", json=wizard_payload(phone="+420608111222", name="Formát A", email=""))
        client.post("/api/lead", json=wizard_payload(phone="608 111 222", name="Formát B", email=""))
        rows = self._clients(client, admin_token, q="608111222")
        assert len(rows) == 1 and rows[0]["bookings_count"] == 2

    def test_client_detail_history_and_total_spent(self, client, admin_token):
        lid = client.post("/api/lead", json=wizard_payload(phone="+420609000111", name="Historie", email="historie@x.cz")).json()["id"]
        client.patch(f"/api/admin/leads/{lid}", json={"status": "done", "final_price": 3300}, headers=auth(admin_token))
        cid = self._clients(client, admin_token, q="609000111")[0]["id"]
        detail = client.get(f"/api/admin/clients/{cid}", headers=auth(admin_token)).json()
        assert detail["client"]["id"] == cid
        assert any(b["id"] == lid for b in detail["bookings"])
        assert self._clients(client, admin_token, q="609000111")[0]["total_spent"] == 3300

    def test_create_client_and_dedup_409(self, client, admin_token):
        r = client.post("/api/admin/clients", json={"name": "Ruční", "phone": "+420777000999"}, headers=auth(admin_token))
        assert r.status_code == 200, r.text
        dup = client.post("/api/admin/clients", json={"name": "Ruční 2", "phone": "777 000 999"}, headers=auth(admin_token))
        assert dup.status_code == 409

    def test_create_client_requires_auth(self, client):
        assert client.post("/api/admin/clients", json={"name": "X"}).status_code == 401

    def test_update_and_delete_client(self, client, admin_token):
        cid = client.post("/api/admin/clients", json={"name": "Uprav", "phone": "+420770111222"}, headers=auth(admin_token)).json()["id"]
        r = client.patch(f"/api/admin/clients/{cid}", json={"notes": "VIP", "city": "Trutnov"}, headers=auth(admin_token))
        assert r.status_code == 200 and r.json()["notes"] == "VIP" and r.json()["city"] == "Trutnov"
        assert client.delete(f"/api/admin/clients/{cid}", headers=auth(admin_token)).status_code == 200
        assert client.get(f"/api/admin/clients/{cid}", headers=auth(admin_token)).status_code == 404

    def test_add_work_to_client(self, client, admin_token):
        cid = client.post("/api/admin/clients", json={"name": "Práce", "phone": "+420771222333"}, headers=auth(admin_token)).json()["id"]
        r = client.post(f"/api/admin/clients/{cid}/bookings", json={
            "service": "strecha", "status": "done", "final_price": 5000, "work_date": "2026-06-10",
        }, headers=auth(admin_token))
        assert r.status_code == 200, r.text
        lead = r.json()
        assert lead["client_id"] == cid and lead["source"] == "admin" and lead["final_price"] == 5000
        assert lead["created_at"].startswith("2026-06-10")
        # it shows in the client's history and total_spent
        detail = client.get(f"/api/admin/clients/{cid}", headers=auth(admin_token)).json()
        assert any(b["id"] == lead["id"] for b in detail["bookings"])
        assert self._clients(client, admin_token, q="771222333")[0]["total_spent"] == 5000

    def test_add_work_missing_client_404(self, client, admin_token):
        r = client.post("/api/admin/clients/nope/bookings", json={"service": "fasada"}, headers=auth(admin_token))
        assert r.status_code == 404

    def test_sync_clients_idempotent(self, client, admin_token):
        client.post("/api/lead", json=wizard_payload(phone="+420772333444", name="Sync Me"))
        first = client.post("/api/admin/clients/sync", headers=auth(admin_token)).json()
        second = client.post("/api/admin/clients/sync", headers=auth(admin_token)).json()
        assert first["clients"] == second["clients"]  # no duplicates on re-run


# ============================================================
#  OWNER SIDE — compose e-mail to customer
# ============================================================
class TestComposeEmail:
    def test_preview_returns_html_without_sending(self, client, admin_token):
        lid = client.post("/api/lead", json=wizard_payload(phone="+420781000001", name="Náhled")).json()["id"]
        r = client.post(f"/api/admin/leads/{lid}/email", json={
            "subject": "Termín potvrzen", "message": "Přijedeme v úterý.", "preview": True,
        }, headers=auth(admin_token))
        assert r.status_code == 200, r.text
        html = r.json()["html"]
        assert "Termín potvrzen" in html and "Přijedeme v úterý." in html
        # a lead that only got a preview has no logged e-mail
        lead = client.get(f"/api/admin/leads/{lid}", headers=auth(admin_token)).json()
        assert not any(e["kind"] == "custom" for e in lead.get("email_log", []))

    def test_preview_includes_review_buttons(self, client, admin_token):
        lid = client.post("/api/lead", json=wizard_payload(phone="+420781000002")).json()["id"]
        r = client.post(f"/api/admin/leads/{lid}/email", json={
            "subject": "Hotovo", "message": "Děkujeme!", "review_google": "https://g.page/r/xyz", "preview": True,
        }, headers=auth(admin_token)).json()
        assert "Ohodnotit na Googlu" in r["html"] and "g.page/r/xyz" in r["html"]

    def test_preview_renders_itemized_offer(self, client, admin_token):
        lid = client.post("/api/lead", json=wizard_payload(phone="+420781000009")).json()["id"]
        r = client.post(f"/api/admin/leads/{lid}/email", json={
            "subject": "Cenová nabídka", "message": "Posílám nabídku.",
            "offer_items": [{"nazev": "Čištění dlažby 100 m²", "kc": 7000},
                            {"nazev": "Zapískování spár", "kc": 2000}],
            "offer_total_czk": 9000, "offer_note": "Cena platí, pokud stav odpovídá fotkám.",
            "preview": True,
        }, headers=auth(admin_token)).json()
        html = r["html"].replace(" ", " ")  # prices use non-breaking spaces
        assert "CENOVÁ NABÍDKA" in html and "Zapískování spár" in html
        assert "9 000 Kč" in html and "Celkem" in html
        assert "odpovídá fotkám" in html

    def test_email_requires_auth(self, client):
        assert client.post("/api/admin/leads/x/email", json={"subject": "a", "message": "b"}).status_code == 401

    def test_email_missing_lead_404(self, client, admin_token):
        r = client.post("/api/admin/leads/nope/email", json={"subject": "a", "message": "b"}, headers=auth(admin_token))
        assert r.status_code == 404

    def test_email_no_recipient_400(self, client, admin_token):
        lid = client.post("/api/lead", json=wizard_payload(phone="+420781000003", email="")).json()["id"]
        r = client.post(f"/api/admin/leads/{lid}/email", json={"subject": "a", "message": "b"}, headers=auth(admin_token))
        assert r.status_code == 400  # lead has no e-mail and no to_override

    def test_real_send_logs_and_moves_status(self, client, admin_token):
        lid = client.post("/api/lead", json=wizard_payload(phone="+420781000004", email="klient@x.cz")).json()["id"]
        r = client.post(f"/api/admin/leads/{lid}/email", json={
            "subject": "Ozýváme se", "message": "Dobrý den.", "set_status": "contacted",
        }, headers=auth(admin_token))
        assert r.status_code == 200 and r.json()["test"] is False
        lead = client.get(f"/api/admin/leads/{lid}", headers=auth(admin_token)).json()
        assert lead["status"] == "contacted"
        assert any(e["kind"] == "custom" for e in lead["email_log"])

    def test_test_copy_does_not_change_status(self, client, admin_token):
        lid = client.post("/api/lead", json=wizard_payload(phone="+420781000005", email="klient@x.cz")).json()["id"]
        r = client.post(f"/api/admin/leads/{lid}/email", json={
            "subject": "Test", "message": "x", "set_status": "done", "to_override": "me@x.cz",
        }, headers=auth(admin_token))
        assert r.status_code == 200 and r.json()["test"] is True and r.json()["sent_to"] == "me@x.cz"
        lead = client.get(f"/api/admin/leads/{lid}", headers=auth(admin_token)).json()
        assert lead["status"] != "done"  # test copy must not move the lead


# ============================================================
#  OWNER SIDE — AI job analysis (Claude API, mocked)
# ============================================================
_FAKE_JSON = (
    '{"summary":"Zarostlá fasáda severní strany.","surface":"fasáda","difficulty":3,'
    '"estimated_hours":"4-6 h","estimated_price_czk":{"min":6000,"max":9000},'
    '"calculation":{"area_m2":100,"area_source":"klient uvedl 100","coefficients":{"zaneseni":1.15,"pristup":1.2,"povrch":1.15},'
    '"line_items":[{"nazev":"Čištění fasády","mnozstvi":100,"jednotka":"m2","hodiny":6.6}],'
    '"cleaning_hours":6.6,"travel_hours":0.8,"labor_hours":7.4,"workers":2,"travel_km_one_way":10,'
    '"materials":[{"nazev":"algicid","kc":600}],'
    '"costs":{"mzdy":1480,"nafta":84,"material":600,"externi":0,"celkem":2164},'
    '"margin_pct":55,"price_czk":4850,"price_per_m2":48},'
    '"needed":{"equipment":["vysokotlaký čistič"],"chemicals":["biocid"],"access":"žebřík","crew":"2"},'
    '"risks":["práce ve výšce"],"recommended_steps":["namočit","otryskat","opláchnout"],'
    '"photo_findings":"zelené řasy v dolní části","market_check":"v pásmu trhu",'
    '"customer_message":"Dobrý den, rádi se u Vás zastavíme — posudek zdarma.","written_estimate":"","confidence":"medium"}'
)


class TestAIAnalysis:
    def _fake(self, calls):
        def _c(system, content):
            calls.append(1)
            return _FAKE_JSON, 1200, 300, "claude-haiku-4-5-20251001"
        return _c

    def test_analyze_requires_auth(self, client):
        assert client.post("/api/admin/leads/x/analyze").status_code == 401

    def test_analyze_missing_lead_404(self, client, admin_token, monkeypatch):
        monkeypatch.setattr(server, "ANTHROPIC_API_KEY", "test-key")
        assert client.post("/api/admin/leads/nope/analyze", headers=auth(admin_token)).status_code == 404

    def test_analyze_without_key_503(self, client, admin_token, monkeypatch):
        monkeypatch.setattr(server, "ANTHROPIC_API_KEY", "")
        lid = client.post("/api/lead", json=wizard_payload(phone="+420790000001")).json()["id"]
        assert client.post(f"/api/admin/leads/{lid}/analyze", headers=auth(admin_token)).status_code == 503

    def test_analyze_ok_parses_and_caches(self, client, admin_token, monkeypatch):
        calls = []
        monkeypatch.setattr(server, "ANTHROPIC_API_KEY", "test-key")
        monkeypatch.setattr(server, "anthropic_complete", self._fake(calls))
        lid = client.post("/api/lead", json=wizard_payload(phone="+420790000002")).json()["id"]
        r = client.post(f"/api/admin/leads/{lid}/analyze", headers=auth(admin_token))
        assert r.status_code == 200, r.text
        a = r.json()
        assert a["surface"] == "fasáda" and a["estimated_price_czk"]["max"] == 9000
        # the itemized calculation passes through and is stored (contract)
        assert a["calculation"]["price_czk"] == 4850 and a["calculation"]["costs"]["celkem"] == 2164
        assert a["market_check"] == "v pásmu trhu"
        assert a["cached"] is False and a["input_tokens"] == 1200
        # cost = 1200/1e6*1.0 + 300/1e6*5.0
        assert abs(a["cost_usd"] - 0.0027) < 1e-6
        assert len(calls) == 1
        # second call is served from cache — no extra AI call
        r2 = client.post(f"/api/admin/leads/{lid}/analyze", headers=auth(admin_token))
        assert r2.json()["cached"] is True and len(calls) == 1
        # force re-runs
        r3 = client.post(f"/api/admin/leads/{lid}/analyze", params={"force": "true"}, headers=auth(admin_token))
        assert r3.json()["cached"] is False and len(calls) == 2

    def test_analyze_bad_json_reports_instead_of_dumping_raw(self, client, admin_token, monkeypatch):
        monkeypatch.setattr(server, "ANTHROPIC_API_KEY", "test-key")
        monkeypatch.setattr(server, "anthropic_complete", lambda s, c: ("není to json, jen text", 10, 5, "m"))
        lid = client.post("/api/lead", json=wizard_payload(phone="+420790000003")).json()["id"]
        a = client.post(f"/api/admin/leads/{lid}/analyze", headers=auth(admin_token)).json()
        # the panel must not show raw model output as the summary
        assert a["confidence"] == "low"
        assert "nepodařilo načíst" in a["summary"] and "není to json" in a["raw_text"]

    def test_analyze_recovers_truncated_json(self, client, admin_token, monkeypatch):
        """The real bug: the model hit max_tokens and the JSON was cut mid-string."""
        truncated = (
            '{"summary":"Zámková dlažba 100 m2.","surface":"dlažba","difficulty":2,'
            '"calculation":{"area_m2":100,"cleaning_hours":4.6,"travel_hours":0.8,'
            '"labor_hours":5.4,"workers":1,"travel_km_one_way":20,'
            '"costs":{"mzdy":1080,"nafta":168,"material":0,"externi":0,"celkem":1248},'
            '"margin_pct":55,"price_czk":2800},'
            '"photo_findings":"Na fotkách vidět: betonová dlažba se středním zanesením, bez vi'
        )
        monkeypatch.setattr(server, "ANTHROPIC_API_KEY", "test-key")
        monkeypatch.setattr(server, "anthropic_complete", lambda s, c: (truncated, 6498, 1287, "m"))
        lid = client.post("/api/lead", json=wizard_payload(phone="+420790000006")).json()["id"]
        a = client.post(f"/api/admin/leads/{lid}/analyze", headers=auth(admin_token)).json()
        assert a["surface"] == "dlažba"                       # parsed, not dumped
        assert a["calculation"]["travel_hours"] == 0.8
        assert a["calculation"]["costs"]["celkem"] == 1248
        assert "raw_text" not in a

    def test_analyze_upstream_error_502(self, client, admin_token, monkeypatch):
        def boom(s, c): raise RuntimeError("api down")
        monkeypatch.setattr(server, "ANTHROPIC_API_KEY", "test-key")
        monkeypatch.setattr(server, "anthropic_complete", boom)
        lid = client.post("/api/lead", json=wizard_payload(phone="+420790000004")).json()["id"]
        assert client.post(f"/api/admin/leads/{lid}/analyze", headers=auth(admin_token)).status_code == 502


# ============================================================
#  Security — token handling, CORS
# ============================================================
class TestSecurity:
    def test_expired_token_401(self, client):
        token = jwt.encode(
            {"sub": ADMIN_EMAIL, "role": "admin",
             "exp": datetime.now(timezone.utc) - timedelta(hours=1)},
            server.JWT_SECRET, algorithm=server.JWT_ALG)
        assert client.get("/api/auth/me", headers=auth(token)).status_code == 401

    def test_tampered_token_401(self, client, admin_token):
        bad = admin_token[:-3] + ("aaa" if not admin_token.endswith("aaa") else "bbb")
        assert client.get("/api/auth/me", headers=auth(bad)).status_code == 401

    def test_non_admin_role_403(self, client):
        token = jwt.encode(
            {"sub": "user@x.cz", "role": "user",
             "exp": datetime.now(timezone.utc) + timedelta(hours=1)},
            server.JWT_SECRET, algorithm=server.JWT_ALG)
        assert client.get("/api/admin/leads", headers=auth(token)).status_code == 403

    def test_cors_allows_configured_origin(self, client):
        r = client.get("/api/health", headers={"Origin": "https://smyjemeto.vercel.app"})
        assert r.headers.get("access-control-allow-origin") == "https://smyjemeto.vercel.app"


# ============================================================
#  E-mail system — status e-mails, Resend audience, logging
# ============================================================
class TestEmailSystem:
    def test_status_email_templates_cover_expected(self):
        assert set(server.STATUS_EMAILS) == {"contacted", "scheduled", "done"}

    def test_render_scheduled_email(self):
        lead = {"name": "Jan", "service": "fasada", "preferred_date": "2026-07-15"}
        out = server.render_status_email_html(lead, "scheduled")
        assert "Fasáda" in out  # service label
        assert "2026-07-15" in out  # date included
        assert "Termín" in out  # title
        assert "Dobrý den Jan" in out

    def test_render_done_email(self):
        out = server.render_status_email_html({"service": "strecha"}, "done")
        assert "Střecha" in out and "Hotovo" in out
        assert "smyjemeto.cz" in out  # branded header/footer

    def test_render_confirmation_email(self):
        lead = server.Lead(name="Jan Novák", phone="+420777123456", service="fasada",
                           city="Trutnov", address="Hlavní 1", consent=True)
        out = server.render_confirmation_html(lead)
        assert "Jan Novák" in out and "Fasáda" in out
        assert "Trutnov" in out and "Hlavní 1" in out  # summary box
        assert "smyjemeto.cz" in out  # branding

    def test_render_email_escapes_name(self):
        out = server.render_status_email_html({"name": "<b>x</b>", "service": "ploty"}, "contacted")
        assert "<b>x</b>" not in out and "&lt;b&gt;" in out

    def test_add_contact_to_audience_calls_resend(self, monkeypatch):
        calls = []
        monkeypatch.setattr(server, "RESEND_API_KEY", "k")
        monkeypatch.setattr(server, "RESEND_AUDIENCE_ID", "aud_1")
        monkeypatch.setattr(server.resend.Contacts, "create", lambda p: calls.append(p) or {"id": "c1"})
        import asyncio as _a
        _a.run(server.add_contact_to_audience("jan@example.cz", "Jan Novák"))
        assert calls and calls[0]["email"] == "jan@example.cz"
        assert calls[0]["first_name"] == "Jan" and calls[0]["last_name"] == "Novák"
        assert calls[0]["audience_id"] == "aud_1"

    def test_add_contact_noop_without_audience(self, monkeypatch):
        calls = []
        monkeypatch.setattr(server, "RESEND_API_KEY", "k")
        monkeypatch.setattr(server, "RESEND_AUDIENCE_ID", "")
        monkeypatch.setattr(server.resend.Contacts, "create", lambda p: calls.append(p))
        import asyncio as _a
        _a.run(server.add_contact_to_audience("jan@example.cz", "Jan"))
        assert calls == []

    def test_send_status_email_sends_and_logs(self, monkeypatch):
        sent, logs = [], []
        monkeypatch.setattr(server, "RESEND_API_KEY", "k")
        monkeypatch.setattr(server.resend.Emails, "send", lambda p: sent.append(p) or {"id": "e1"})

        async def fake_log(lead_id, kind, ok):
            logs.append((lead_id, kind, ok))

        monkeypatch.setattr(server, "log_email", fake_log)
        lead = {"id": "L1", "email": "jan@example.cz", "name": "Jan", "service": "dlazba"}
        import asyncio as _a
        _a.run(server.send_status_email(lead, "scheduled"))
        assert sent and sent[0]["to"] == ["jan@example.cz"]
        assert "Zámková dlažba" in sent[0]["html"]
        assert logs and logs[0][1] == "status:scheduled" and logs[0][2] is True

    def test_send_status_email_noop_without_email(self, monkeypatch):
        sent = []
        monkeypatch.setattr(server, "RESEND_API_KEY", "k")
        monkeypatch.setattr(server.resend.Emails, "send", lambda p: sent.append(p))
        import asyncio as _a
        _a.run(server.send_status_email({"id": "L", "email": None, "service": "fasada"}, "done"))
        assert sent == []


# ============================================================
#  Rate limiting (/api/lead = 6/hour per IP)
# ============================================================
class TestRateLimit:
    def test_seventh_lead_in_an_hour_is_429(self, client):
        # best-effort reset of the in-memory window, then enable the limiter
        try:
            server.limiter._storage.reset()
        except Exception:
            pass
        server.limiter.enabled = True
        try:
            codes = []
            for i in range(7):
                r = client.post("/api/lead", json={
                    "name": "RL", "phone": f"+4206770000{i}", "service": "fasada",
                    "city": "Praha", "address": "Hlavní 1", "consent": True,
                })
                codes.append(r.status_code)
            assert codes[:6] == [200] * 6, codes
            assert codes[6] == 429, codes
        finally:
            server.limiter.enabled = False
