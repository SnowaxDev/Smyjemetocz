from dotenv import load_dotenv
from pathlib import Path
import os

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from contextlib import asynccontextmanager
from fastapi import FastAPI, APIRouter, HTTPException, Request, Depends, Query
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import logging
import asyncio
import re
import html
import json
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Literal
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
import resend
from slowapi import Limiter
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from starlette.responses import JSONResponse

# ============== Config ==============
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

RESEND_API_KEY = os.environ.get('RESEND_API_KEY', '')
SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'onboarding@resend.dev')
BUSINESS_EMAIL = os.environ.get('BUSINESS_EMAIL', 'info@smyjemeto.cz')
# Optional Resend Audience (contact list) — new customers are added to it.
RESEND_AUDIENCE_ID = os.environ.get('RESEND_AUDIENCE_ID', '')
resend.api_key = RESEND_API_KEY

# Brand / contact details used in customer e-mails.
BRAND_NAME = "smyjemeto.cz"
BRAND_REGION = os.environ.get('BRAND_REGION', 'Dvůr Králové nad Labem a okolí (~50 km)')
BUSINESS_PHONE = os.environ.get('BUSINESS_PHONE', '+420 730 588 372')
BUSINESS_ICO = os.environ.get('BUSINESS_ICO', '24889229')

# ---- Claude API (AI analýza zakázek, admin-only) ----
ANTHROPIC_API_KEY = os.environ.get('ANTHROPIC_API_KEY', '')
ANTHROPIC_MODEL = os.environ.get('ANTHROPIC_MODEL', 'claude-haiku-4-5-20251001')
AI_MAX_PHOTOS = int(os.environ.get('AI_MAX_PHOTOS', '3'))     # kolik fotek poslat do vision
AI_MAX_TOKENS = int(os.environ.get('AI_MAX_TOKENS', '4000'))  # strop výstupu (musí se vejít celý JSON)
# Ceny za 1M tokenů (USD) — přenastavitelné podle modelu; slouží jen pro odhad nákladu.
AI_PRICE_IN = float(os.environ.get('AI_PRICE_IN', '1.0'))
AI_PRICE_OUT = float(os.environ.get('AI_PRICE_OUT', '5.0'))

JWT_SECRET = os.environ['JWT_SECRET']
JWT_ALG = "HS256"
JWT_EXP_DAYS = 7
ADMIN_EMAIL = os.environ.get('ADMIN_EMAIL', 'admin@smyjemeto.cz')
ADMIN_PASSWORD = os.environ.get('ADMIN_PASSWORD', 'changeme')


# ============== Lifespan ==============
@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        boot_log = logging.getLogger("startup")
        existing = await db.users.find_one({"email": ADMIN_EMAIL.lower()})
        if existing is None:
            await db.users.insert_one({
                "email": ADMIN_EMAIL.lower(),
                "password_hash": hash_password(ADMIN_PASSWORD),
                "role": "admin",
                "created_at": datetime.now(timezone.utc).isoformat(),
            })
            boot_log.info(f"Seeded admin {ADMIN_EMAIL}")
            if ADMIN_PASSWORD == "changeme":
                boot_log.warning(
                    "ADMIN_PASSWORD not set — admin seeded with insecure default 'changeme'. "
                    "Set the ADMIN_PASSWORD env var before going live."
                )
        else:
            # Only rotate the password when it is *explicitly* provided via env
            # (never silently reset it to the default on every boot).
            env_pw = os.environ.get("ADMIN_PASSWORD")
            if env_pw and env_pw != "changeme" and not verify_password(env_pw, existing["password_hash"]):
                await db.users.update_one(
                    {"email": ADMIN_EMAIL.lower()},
                    {"$set": {"password_hash": hash_password(env_pw)}},
                )
                boot_log.info("Admin password rotated from ADMIN_PASSWORD env var.")
        await db.users.create_index("email", unique=True)
        await db.leads.create_index([("created_at", -1)])
        await db.leads.create_index("status")
    except Exception as e:
        logging.getLogger("startup").error(f"startup error: {e}")
    yield
    client.close()


limiter = Limiter(key_func=get_remote_address)
app = FastAPI(title="smyjemeto.cz API", lifespan=lifespan)
app.state.limiter = limiter


@app.exception_handler(RateLimitExceeded)
async def rate_limit_handler(request: Request, exc: RateLimitExceeded):
    return JSONResponse(
        status_code=429,
        content={"detail": "Příliš mnoho pokusů. Zkuste to prosím za chvíli."},
    )


api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


# ============== Auth helpers ==============
def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False


def create_token(email: str) -> str:
    payload = {
        "sub": email,
        "role": "admin",
        "exp": datetime.now(timezone.utc) + timedelta(days=JWT_EXP_DAYS),
        "iat": datetime.now(timezone.utc),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)


async def require_admin(request: Request) -> dict:
    auth = request.headers.get("Authorization", "")
    if not auth.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Chybí token.")
    token = auth[7:]
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token vypršel.")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Neplatný token.")
    if payload.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Nedostatečná oprávnění.")
    return {"email": payload.get("sub"), "role": payload.get("role")}


# ============== Models ==============
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
MIN_FILL_MS = 2500              # forms filled faster than this are almost certainly bots
MAX_PHOTO_BYTES = 4_500_000     # per-photo cap (base64 chars)
MAX_PHOTOS_TOTAL_BYTES = 12_000_000  # keep the whole document well under Mongo's 16MB BSON limit
MAX_PORTFOLIO_GALLERY = 12      # extra photos per portfolio item (beyond before/after)


def cap_base64_photos(photos, *, reserved=0, max_count=MAX_PORTFOLIO_GALLERY,
                      per=MAX_PHOTO_BYTES, total=MAX_PHOTOS_TOTAL_BYTES):
    """Keep a list of base64 data-URI photos within per-photo and total byte
    budgets (so the Mongo document stays under the 16MB BSON limit). `reserved`
    is bytes already spent by other images on the same document (before/after)."""
    out, running = [], reserved
    for p in (photos or [])[:max_count]:
        if not (isinstance(p, str) and len(p) < per):
            continue
        if running + len(p) > total:
            break
        out.append(p)
        running += len(p)
    return out


ServiceLiteral = Literal['fasada', 'dlazba', 'strecha', 'terasa', 'cesta', 'ploty', 'jine']
LeadStatus = Literal['new', 'contacted', 'scheduled', 'done', 'archived', 'rejected']


# ---- CRM client pairing helpers ----
def norm_phone(p):
    """Last 9 digits — matches the same number written with/without +420, 00420, spaces."""
    digits = re.sub(r"\D", "", p or "")
    return digits[-9:] if len(digits) >= 9 else digits


def norm_email(e):
    return (e or "").strip().lower()


def lead_matches_client(lead, client):
    if lead.get("client_id") and lead["client_id"] == client.get("id"):
        return True
    pn, en = client.get("phone_norm"), client.get("email_norm")
    if pn and norm_phone(lead.get("phone")) == pn:
        return True
    if en and lead.get("email") and norm_email(lead.get("email")) == en:
        return True
    return False


async def upsert_client(name=None, phone=None, email=None, city=None, address=None, client_id=None):
    """Find a client by id / normalized phone / normalized email; fill only the
    fields that are still empty (never overwrite an admin edit); create if new.
    Returns the client id."""
    pn = norm_phone(phone) if phone else ""
    en = norm_email(email) if email else ""
    existing = None
    if client_id:
        existing = await db.clients.find_one({"id": client_id})
    if not existing and pn:
        existing = await db.clients.find_one({"phone_norm": pn})
    if not existing and en:
        existing = await db.clients.find_one({"email_norm": en})
    if existing:
        patch = {}
        for k, v in (("name", name), ("email", email), ("phone", phone), ("city", city), ("address", address)):
            if v and not existing.get(k):
                patch[k] = v
        if pn and not existing.get("phone_norm"):
            patch["phone_norm"] = pn
        if en and not existing.get("email_norm"):
            patch["email_norm"] = en
        if patch:
            patch["updated_at"] = datetime.now(timezone.utc).isoformat()
            await db.clients.update_one({"id": existing["id"]}, {"$set": patch})
        return existing["id"]
    c = Client(name=name or None, phone=phone or None, email=email or None,
               city=city or None, address=address or None, phone_norm=pn or None, email_norm=en or None)
    doc = c.model_dump()
    doc["created_at"] = doc["created_at"].isoformat()
    doc["updated_at"] = doc["updated_at"].isoformat()
    await db.clients.insert_one(doc)
    return c.id

SERVICE_LABELS = {
    'fasada': 'Fasáda', 'dlazba': 'Zámková dlažba', 'strecha': 'Střecha',
    'terasa': 'Terasa / dřevo', 'cesta': 'Příjezdová cesta',
    'ploty': 'Ploty a brány', 'jine': 'Jiné',
}

STATUS_LABELS = {
    'new': 'Nová', 'contacted': 'Kontaktováno', 'scheduled': 'Naplánováno',
    'done': 'Hotovo', 'archived': 'Archivováno', 'rejected': 'Zamítnuto',
}

# Customer-facing e-mails sent automatically when the owner moves a lead to one
# of these statuses. {service} and {date} are filled in at render time.
STATUS_EMAILS = {
    'contacted': {
        'subject': 'Ozýváme se k vaší poptávce — smyjemeto.cz',
        'title': 'Ozýváme se vám',
        'body': 'přijali jsme vaši poptávku na <b>{service}</b> a začínáme ji řešit. Brzy se vám ozveme s dalšími detaily.',
    },
    'scheduled': {
        'subject': 'Termín je domluvený — smyjemeto.cz',
        'title': 'Termín je domluvený ✅',
        'body': 'vaši zakázku <b>{service}</b> máme naplánovanou{date}. Těšíme se, že vám vrátíme čistotu jako z prvního dne.',
    },
    'done': {
        'subject': 'Hotovo, děkujeme! — smyjemeto.cz',
        'title': 'Hotovo — děkujeme! ✨',
        'body': 'práce na <b>{service}</b> je dokončena. Moc děkujeme za důvěru. Budeme rádi, když nás doporučíte známým nebo nám napíšete krátkou recenzi.',
    },
}


class LeadCreate(BaseModel):
    model_config = ConfigDict(extra="ignore")
    name: Optional[str] = None
    phone: str = Field(..., min_length=6, max_length=30)
    email: Optional[str] = None
    service: ServiceLiteral
    city: Optional[str] = None
    message: Optional[str] = Field(default=None, max_length=2000)
    consent: bool
    website: Optional[str] = ""
    started_at: Optional[int] = None
    photos: Optional[List[str]] = Field(default_factory=list)  # base64 data URIs
    address: Optional[str] = Field(default=None, max_length=200)
    preferred_date: Optional[str] = None  # ISO date YYYY-MM-DD
    preferred_time_slot: Optional[Literal['morning', 'afternoon', 'evening', 'flexible']] = None
    area_size: Optional[str] = Field(default=None, max_length=60)  # free-form like "120 m²"


class Lead(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: Optional[str] = None
    phone: str
    email: Optional[str] = None
    service: str
    city: Optional[str] = None
    message: Optional[str] = None
    consent: bool
    photos: List[str] = Field(default_factory=list)
    address: Optional[str] = None
    preferred_date: Optional[str] = None
    preferred_time_slot: Optional[str] = None
    area_size: Optional[str] = None
    status: str = "new"
    notes: Optional[str] = None
    estimated_price: Optional[int] = None  # odhad
    final_price: Optional[int] = None       # reálná fakturovaná cena (obrat)
    client_id: Optional[str] = None         # vazba na CRM klienta (ruční přidání)
    ai_analysis: Optional[dict] = None      # poslední AI rozbor zakázky (admin)
    email_log: List[dict] = Field(default_factory=list)
    source: str = "web"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class LeadResponse(BaseModel):
    id: str
    created_at: datetime
    status: str = "ok"


class LeadUpdate(BaseModel):
    status: Optional[LeadStatus] = None
    notes: Optional[str] = Field(default=None, max_length=4000)
    # editable client data
    name: Optional[str] = Field(default=None, max_length=120)
    phone: Optional[str] = Field(default=None, min_length=3, max_length=30)
    email: Optional[str] = None
    service: Optional[ServiceLiteral] = None
    city: Optional[str] = Field(default=None, max_length=120)
    address: Optional[str] = Field(default=None, max_length=200)
    area_size: Optional[str] = Field(default=None, max_length=60)
    message: Optional[str] = Field(default=None, max_length=2000)
    preferred_date: Optional[str] = None
    preferred_time_slot: Optional[Literal['morning', 'afternoon', 'evening', 'flexible']] = None
    estimated_price: Optional[int] = Field(default=None, ge=0, le=100_000_000)
    final_price: Optional[int] = Field(default=None, ge=0, le=100_000_000)


class LeadAdminCreate(BaseModel):
    """Lead/client created manually from the admin dashboard."""
    name: str = Field(..., min_length=1, max_length=120)
    phone: str = Field(..., min_length=3, max_length=30)
    email: Optional[str] = None
    service: ServiceLiteral = "jine"
    city: Optional[str] = Field(default=None, max_length=120)
    address: Optional[str] = Field(default=None, max_length=200)
    area_size: Optional[str] = Field(default=None, max_length=60)
    message: Optional[str] = Field(default=None, max_length=2000)
    notes: Optional[str] = Field(default=None, max_length=4000)
    status: LeadStatus = "new"
    estimated_price: Optional[int] = Field(default=None, ge=0, le=100_000_000)
    final_price: Optional[int] = Field(default=None, ge=0, le=100_000_000)


# ---- CRM clients ----
class Client(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    city: Optional[str] = None
    address: Optional[str] = None
    notes: Optional[str] = None
    phone_norm: Optional[str] = None   # posledních 9 číslic — párování
    email_norm: Optional[str] = None   # lower/trim — párování
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ClientCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    phone: Optional[str] = Field(default=None, max_length=30)
    email: Optional[str] = None
    city: Optional[str] = Field(default=None, max_length=120)
    address: Optional[str] = Field(default=None, max_length=200)
    notes: Optional[str] = Field(default=None, max_length=4000)


class ClientUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    phone: Optional[str] = Field(default=None, max_length=30)
    email: Optional[str] = None
    city: Optional[str] = Field(default=None, max_length=120)
    address: Optional[str] = Field(default=None, max_length=200)
    notes: Optional[str] = Field(default=None, max_length=4000)


class ClientBookingCreate(BaseModel):
    """Add a job/work to a client from the CRM."""
    service: ServiceLiteral = "jine"
    status: LeadStatus = "done"
    work_date: Optional[str] = None  # ISO date; becomes created_at so it lands on the right day
    estimated_price: Optional[int] = Field(default=None, ge=0, le=100_000_000)
    final_price: Optional[int] = Field(default=None, ge=0, le=100_000_000)
    area_size: Optional[str] = Field(default=None, max_length=60)
    message: Optional[str] = Field(default=None, max_length=2000)


class OfferItem(BaseModel):
    nazev: str = Field(..., min_length=1, max_length=160)
    kc: Optional[int] = Field(default=None, ge=0, le=100_000_000)


class ComposeEmail(BaseModel):
    """Custom e-mail to a customer, with optional CTA, review buttons and an
    itemized price offer."""
    subject: str = Field(..., min_length=1, max_length=200)
    message: str = Field(..., min_length=1, max_length=8000)
    offer_items: Optional[List[OfferItem]] = None
    offer_total_czk: Optional[int] = Field(default=None, ge=0, le=100_000_000)
    offer_note: Optional[str] = Field(default=None, max_length=1000)
    cta_label: Optional[str] = Field(default=None, max_length=60)
    cta_url: Optional[str] = Field(default=None, max_length=500)
    review_google: Optional[str] = Field(default=None, max_length=500)
    review_seznam: Optional[str] = Field(default=None, max_length=500)
    set_status: Optional[LeadStatus] = None
    to_override: Optional[str] = None  # send a test copy here instead of the customer
    preview: bool = False              # true → return html, don't send


class LoginRequest(BaseModel):
    email: str
    password: str


class LoginResponse(BaseModel):
    token: str
    email: str
    role: str = "admin"


class PortfolioItemCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=120)
    location: str = Field(..., min_length=1, max_length=120)
    category: ServiceLiteral
    before: str  # base64 data URI
    after: str   # base64 data URI
    photos: List[str] = Field(default_factory=list)  # další fotky ze zakázky (galerie)
    description: Optional[str] = Field(default=None, max_length=2000)  # postup práce / popis
    work_date: Optional[str] = None  # datum realizace, ISO date YYYY-MM-DD


class PortfolioItem(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    location: str
    category: str
    before: str
    after: str
    photos: List[str] = Field(default_factory=list)
    description: Optional[str] = None
    work_date: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class PortfolioItemUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=120)
    location: Optional[str] = Field(default=None, min_length=1, max_length=120)
    category: Optional[ServiceLiteral] = None
    photos: Optional[List[str]] = None
    description: Optional[str] = Field(default=None, max_length=2000)
    work_date: Optional[str] = None


# ============== Email ==============
def render_lead_email_html(lead: Lead) -> str:
    label = SERVICE_LABELS.get(lead.service, lead.service)
    slot_map = {"morning": "Dopoledne", "afternoon": "Odpoledne", "evening": "Podvečer", "flexible": "Flexibilně"}
    rows = [
        ("Jméno", lead.name or "—"),
        ("Telefon", lead.phone),
        ("E-mail", lead.email or "—"),
        ("Služba", label),
        ("Plocha", lead.area_size or "—"),
        ("Město", lead.city or "—"),
        ("Adresa", lead.address or "—"),
        ("Preferovaný termín", lead.preferred_date or "—"),
        ("Část dne", slot_map.get(lead.preferred_time_slot or "", "—")),
        ("Zpráva", lead.message or "—"),
        ("Fotek", str(len(lead.photos)) if lead.photos else "0"),
        ("Souhlas", "Ano" if lead.consent else "Ne"),
        ("Čas", lead.created_at.strftime("%d.%m.%Y %H:%M")),
    ]
    # Escape every value — these come from untrusted form input and must not be able to
    # inject markup / links into the notification e-mail.
    rows_html = "".join(
        f"<tr><td style='padding:8px 12px;color:#5D7488;font-size:13px;border-bottom:1px solid #E8EEF2;width:140px'>{html.escape(str(k))}</td>"
        f"<td style='padding:8px 12px;color:#0A1F33;font-size:14px;border-bottom:1px solid #E8EEF2'>{html.escape(str(v))}</td></tr>"
        for k, v in rows
    )
    phone_href = re.sub(r"[^\d+]", "", lead.phone)
    return f"""<!doctype html><html><body style="margin:0;background:#E8EEF2;font-family:Inter,Arial,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#E8EEF2;padding:32px 0"><tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:24px;overflow:hidden;box-shadow:0 6px 24px rgba(10,31,51,0.08)">
<tr><td style="background:linear-gradient(135deg,#0099DB,#22D3EE);padding:28px 32px">
<h1 style="margin:0;color:#fff;font-family:Montserrat,Arial,sans-serif;font-size:22px;font-weight:800">Nová poptávka — smyjemeto.cz</h1>
<p style="margin:6px 0 0;color:rgba(255,255,255,0.9);font-size:14px">Někdo si vyžádal bezplatný posudek.</p></td></tr>
<tr><td style="padding:24px 32px"><table width="100%" cellpadding="0" cellspacing="0">{rows_html}</table></td></tr>
<tr><td style="padding:0 32px 28px"><a href="tel:{phone_href}" style="display:inline-block;background:#0099DB;color:#fff;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:600;font-family:Montserrat,Arial,sans-serif">Zavolat zpět</a></td></tr>
<tr><td style="background:#0A1F33;padding:18px 32px;color:#E8EEF2;font-size:12px">smyjemeto.cz · vysokotlaké čištění · Dvůr Králové n. L.</td></tr>
</table></td></tr></table></body></html>"""


def _brand_header(title: str, subtitle: str = "") -> str:
    sub = (f'<p style="margin:8px 0 0;color:rgba(255,255,255,0.92);font-size:14px;'
           f'line-height:1.5">{html.escape(subtitle)}</p>') if subtitle else ""
    return (
        '<div style="background:linear-gradient(135deg,#0099DB 0%,#22D3EE 100%);padding:30px 34px 28px;color:#fff">'
        '<div style="font-family:Montserrat,Arial,sans-serif;font-weight:800;font-size:15px;letter-spacing:.4px">'
        '<span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:#fff;'
        'margin-right:8px;vertical-align:middle;opacity:.9"></span>'
        'smyjemeto<span style="opacity:.7">.cz</span>'
        '<span style="font-weight:600;opacity:.8"> · vysokotlaké čištění</span></div>'
        f'<h2 style="margin:16px 0 0;font-family:Montserrat,Arial,sans-serif;font-size:23px;'
        f'font-weight:800;line-height:1.25">{html.escape(title)}</h2>{sub}</div>'
    )


def _brand_footer() -> str:
    contact = []
    if BUSINESS_PHONE:
        contact.append(f"📞 {html.escape(BUSINESS_PHONE)}")
    contact.append(f"✉️ {html.escape(BUSINESS_EMAIL)}")
    ico_line = f' · IČO {html.escape(BUSINESS_ICO)}' if BUSINESS_ICO else ''
    return (
        '<div style="background:#0A1F33;padding:22px 34px;color:#AFC2D2;font-size:12px;line-height:1.8">'
        '<div style="font-family:Montserrat,Arial,sans-serif;font-weight:800;font-size:14px;color:#fff">'
        'smyjemeto.cz</div>'
        '<div style="color:#7F96A9;margin-top:2px">Čistota bez starostí — smyjeme to za vás.</div>'
        f'<div style="margin-top:10px">{html.escape(BRAND_REGION)}</div>'
        f'<div style="margin-top:2px">{"  ·  ".join(contact)}{ico_line}</div>'
        '</div>'
    )


def _email_shell(inner: str) -> str:
    return (
        '<div style="font-family:Inter,-apple-system,Segoe UI,Arial,sans-serif;background:#EEF3F6;padding:32px 16px">'
        '<div style="max-width:600px;margin:0 auto;background:#fff;border-radius:20px;overflow:hidden;'
        f'box-shadow:0 8px 30px rgba(10,31,51,.10)">{inner}</div>'
        '<div style="max-width:600px;margin:14px auto 0;text-align:center;color:#8AA0B0;font-size:11px">'
        'Tento e-mail vám přišel na základě vaší poptávky na smyjemeto.cz.</div></div>'
    )


def _email_button(href: str, label: str) -> str:
    """Bulletproof (table-based) pill CTA button for e-mails."""
    return (
        '<table cellpadding="0" cellspacing="0" role="presentation" style="margin:18px 0 2px">'
        f'<tr><td style="border-radius:999px;background:#0099DB">'
        f'<a href="{html.escape(href, quote=True)}" style="display:inline-block;padding:12px 26px;color:#fff;'
        'text-decoration:none;font-family:Montserrat,Arial,sans-serif;font-weight:700;font-size:14px">'
        f'{html.escape(label)}</a></td></tr></table>'
    )


def render_status_email_html(lead: dict, status: str) -> str:
    """Branded customer e-mail for a status change (confirmed/scheduled/done)."""
    tpl = STATUS_EMAILS[status]
    label = SERVICE_LABELS.get(lead.get("service"), lead.get("service") or "vaši zakázku")
    safe_name = html.escape(lead.get("name") or "")
    date = ""
    if status == "scheduled" and lead.get("preferred_date"):
        date = f" na termín {html.escape(str(lead['preferred_date']))}"
    body = tpl["body"].format(service=html.escape(str(label)), date=date)
    inner = (
        _brand_header(tpl["title"])
        + '<div style="padding:28px 34px;color:#0A1F33;font-size:15px;line-height:1.6">'
        + f'<p style="margin:0 0 12px">Dobrý den{(" " + safe_name) if safe_name else ""},</p>'
        + f'<p style="margin:0 0 4px">{body}</p></div>'
        + _brand_footer()
    )
    return _email_shell(inner)


def render_confirmation_html(lead: Lead) -> str:
    """Branded 'thanks, we'll be in touch' e-mail sent to the customer with a summary."""
    label = SERVICE_LABELS.get(lead.service, lead.service)
    slot_map = {"morning": "Dopoledne", "afternoon": "Odpoledne", "evening": "Podvečer", "flexible": "Flexibilně"}
    safe_name = html.escape(lead.name) if lead.name else ""
    rows = [
        ("Služba", label),
        ("Místo", ", ".join([x for x in [lead.city, lead.address] if x]) or "—"),
    ]
    term = " · ".join([x for x in [lead.preferred_date, slot_map.get(lead.preferred_time_slot or "", "")] if x])
    if term:
        rows.append(("Termín (orientačně)", term))
    rows_html = "".join(
        f'<tr><td style="padding:5px 0;color:#5D7488;font-size:13px;width:150px">{html.escape(k)}</td>'
        f'<td style="padding:5px 0;color:#0A1F33;font-size:14px;font-weight:600">{html.escape(str(v))}</td></tr>'
        for k, v in rows
    )
    inner = (
        _brand_header("Děkujeme, ozveme se vám!", "Vaši nezávaznou poptávku jsme přijali.")
        + '<div style="padding:28px 34px;color:#0A1F33;font-size:15px;line-height:1.6">'
        + f'<p style="margin:0 0 12px">Dobrý den{(" " + safe_name) if safe_name else ""},</p>'
        + '<p style="margin:0 0 14px">přijali jsme vaši poptávku. Do 24 hodin se vám ozveme s cenou a termínem bezplatného posudku.</p>'
        + '<table style="width:100%;border-collapse:collapse;background:#F3F7FA;border-radius:14px">'
        + '<tr><td style="padding:14px 16px 2px"><b style="font-family:Montserrat,Arial,sans-serif;font-size:12px;color:#0099DB;letter-spacing:.4px">VAŠE POPTÁVKA</b></td></tr>'
        + f'<tr><td style="padding:0 16px 14px"><table style="width:100%">{rows_html}</table></td></tr></table>'
        + (_email_button(f"tel:{re.sub(r'[^0-9+]', '', BUSINESS_PHONE)}", f"Zavolat {BUSINESS_PHONE}") if BUSINESS_PHONE else "")
        + '<p style="margin:14px 0 0;color:#5D7488;font-size:13px">Potřebujete něco upřesnit? Stačí odpovědět na tento e-mail — dorazí přímo k nám.</p>'
        + '</div>'
        + _brand_footer()
    )
    return _email_shell(inner)


def _kc(v) -> str:
    if v is None or v == "":
        return "—"
    try:
        return f"{int(v):,}".replace(",", " ") + " Kč"
    except Exception:
        return html.escape(str(v))


def _offer_table(items, total, note) -> str:
    """Itemized price offer block (SeknuTo-style quote) for the customer e-mail."""
    if not items and total is None:
        return ""
    rows = "".join(
        '<tr>'
        f'<td style="padding:9px 0;border-bottom:1px solid #E1EAF0;color:#0A1F33;font-size:14px">{html.escape(str(i.get("nazev", "")))}</td>'
        f'<td style="padding:9px 0;border-bottom:1px solid #E1EAF0;color:#0A1F33;font-size:14px;text-align:right;white-space:nowrap">{_kc(i.get("kc"))}</td>'
        '</tr>'
        for i in (items or [])
    )
    total_row = (
        '<tr>'
        '<td style="padding:14px 0 0;font-family:Montserrat,Arial,sans-serif;font-weight:800;font-size:15px;color:#0A1F33">Celkem</td>'
        f'<td style="padding:14px 0 0;text-align:right;font-family:Montserrat,Arial,sans-serif;font-weight:800;font-size:19px;color:#0099DB;white-space:nowrap">{_kc(total)}</td>'
        '</tr>'
    ) if total is not None else ""
    note_html = (f'<p style="margin:14px 0 0;color:#5D7488;font-size:12.5px;line-height:1.6">{html.escape(note)}</p>') if note else ""
    return (
        '<div style="margin-top:22px;background:#F3F7FA;border:1px solid #E1EAF0;border-radius:14px;padding:18px 20px">'
        '<div style="font-family:Montserrat,Arial,sans-serif;font-size:12px;color:#0099DB;letter-spacing:.5px;font-weight:800">CENOVÁ NABÍDKA</div>'
        f'<table style="width:100%;border-collapse:collapse;margin-top:10px">{rows}{total_row}</table>{note_html}</div>'
    )


def render_compose_html(lead: dict, subject: str, message: str, cta_label=None, cta_url=None,
                        review_google=None, review_seznam=None,
                        offer_items=None, offer_total=None, offer_note=None) -> str:
    """Branded custom e-mail: free-text body + optional CTA and review buttons."""
    safe_name = html.escape(lead.get("name") or "")
    body_html = html.escape(message).replace("\n", "<br>")
    buttons = ""
    if cta_label and cta_url:
        buttons += _email_button(cta_url, cta_label)
    if review_google:
        buttons += _email_button(review_google, "★ Ohodnotit na Googlu")
    if review_seznam:
        buttons += _email_button(review_seznam, "★ Ohodnotit na Seznamu")
    label = SERVICE_LABELS.get(lead.get("service"), lead.get("service") or "")
    info_rows = [("Služba", label)]
    place = ", ".join([x for x in [lead.get("city"), lead.get("address")] if x])
    if place:
        info_rows.append(("Místo", place))
    rows_html = "".join(
        f'<tr><td style="padding:5px 0;color:#5D7488;font-size:13px;width:150px">{html.escape(k)}</td>'
        f'<td style="padding:5px 0;color:#0A1F33;font-size:14px;font-weight:600">{html.escape(str(v))}</td></tr>'
        for k, v in info_rows if v
    )
    info = (
        '<table style="width:100%;border-collapse:collapse;background:#F3F7FA;border-radius:14px;margin-top:16px">'
        '<tr><td style="padding:12px 16px 2px"><b style="font-family:Montserrat,Arial,sans-serif;font-size:12px;color:#0099DB;letter-spacing:.4px">ZAKÁZKA</b></td></tr>'
        f'<tr><td style="padding:0 16px 12px"><table style="width:100%">{rows_html}</table></td></tr></table>'
    ) if rows_html else ""
    inner = (
        _brand_header(subject)
        + '<div style="padding:28px 34px;color:#0A1F33;font-size:15px;line-height:1.6">'
        + f'<p style="margin:0 0 12px">Dobrý den{(" " + safe_name) if safe_name else ""},</p>'
        + f'<p style="margin:0 0 8px;line-height:1.6">{body_html}</p>'
        + _offer_table(offer_items, offer_total, offer_note)
        + buttons + info
        + '</div>'
        + _brand_footer()
    )
    return _email_shell(inner)


async def log_email(lead_id: str, kind: str, ok: bool):
    """Append a sent-mail record to the lead so the owner sees what went out."""
    if not lead_id:
        return
    try:
        await db.leads.update_one(
            {"id": lead_id},
            {"$push": {"email_log": {"kind": kind, "ok": ok, "at": datetime.now(timezone.utc).isoformat()}}},
        )
    except Exception as e:
        logger.error(f"log_email failed: {e}")


async def add_contact_to_audience(email: Optional[str], name: Optional[str]):
    """Add the customer to the Resend Audience (contact list), if configured."""
    if not RESEND_API_KEY or not RESEND_AUDIENCE_ID or not email:
        return
    first, _, last = (name or "").partition(" ")
    try:
        await asyncio.to_thread(resend.Contacts.create, {
            "audience_id": RESEND_AUDIENCE_ID,
            "email": email,
            "first_name": first or "",
            "last_name": last or "",
            "unsubscribed": False,
        })
    except Exception as e:
        logger.error(f"resend audience add failed: {e}")


async def send_status_email(lead: dict, status: str):
    """Send the customer the e-mail tied to a new status (if it has a template)."""
    if not RESEND_API_KEY or status not in STATUS_EMAILS:
        return
    email = lead.get("email")
    if not email:
        return
    ok = False
    try:
        await asyncio.to_thread(resend.Emails.send, {
            "from": SENDER_EMAIL, "to": [email],
            "reply_to": BUSINESS_EMAIL,
            "subject": STATUS_EMAILS[status]["subject"],
            "html": render_status_email_html(lead, status),
        })
        ok = True
    except Exception as e:
        logger.error(f"resend status email failed: {e}")
    await log_email(lead.get("id"), f"status:{status}", ok)


async def send_lead_emails(lead: Lead):
    # Always try to register the customer in the Resend Audience (independent of e-mail send).
    await add_contact_to_audience(lead.email, lead.name)

    if not RESEND_API_KEY:
        return
    business_html = render_lead_email_html(lead)
    label = SERVICE_LABELS.get(lead.service, lead.service)
    try:
        await asyncio.to_thread(resend.Emails.send, {
            "from": SENDER_EMAIL, "to": [BUSINESS_EMAIL],
            "subject": f"Nová poptávka — {label} ({lead.phone})", "html": business_html,
        })
    except Exception as e:
        logger.error(f"resend business email failed: {e}")

    if lead.email:
        ok = False
        try:
            await asyncio.to_thread(resend.Emails.send, {
                "from": SENDER_EMAIL, "to": [lead.email],
                "reply_to": BUSINESS_EMAIL,
                "subject": "Děkujeme za poptávku — smyjemeto.cz",
                "html": render_confirmation_html(lead),
            })
            ok = True
        except Exception as e:
            logger.error(f"resend confirm email failed: {e}")
        await log_email(lead.id, "confirmation", ok)


# ============== Public routes ==============
@api_router.get("/")
async def root():
    return {"service": "smyjemeto.cz", "status": "ok"}


@api_router.get("/health")
async def health():
    return {"status": "healthy", "time": datetime.now(timezone.utc).isoformat()}


@api_router.post("/lead", response_model=LeadResponse)
@limiter.limit("6/hour")
async def create_lead(request: Request, payload: LeadCreate):
    # honeypot — hidden field only bots fill in
    if payload.website and payload.website.strip():
        return LeadResponse(id=str(uuid.uuid4()), created_at=datetime.now(timezone.utc))

    # timing trap — only enforced when the client provided started_at (real form does);
    # submissions completed inhumanly fast are treated like the honeypot (silent accept).
    if payload.started_at:
        try:
            now_ms = int(datetime.now(timezone.utc).timestamp() * 1000)
            elapsed_ms = now_ms - int(payload.started_at)
            if 0 <= elapsed_ms < MIN_FILL_MS:
                return LeadResponse(id=str(uuid.uuid4()), created_at=datetime.now(timezone.utc))
        except (ValueError, TypeError):
            pass

    if not payload.consent:
        raise HTTPException(status_code=400, detail="Bez souhlasu se zpracováním nelze odeslat.")

    # required customer fields (name, city, address) — friendly Czech messages
    if not (payload.name or "").strip():
        raise HTTPException(status_code=400, detail="Zadejte prosím jméno.")
    if not (payload.city or "").strip():
        raise HTTPException(status_code=400, detail="Zadejte prosím město.")
    if not (payload.address or "").strip():
        raise HTTPException(status_code=400, detail="Zadejte prosím adresu.")

    # cap photos — per-photo and total, so the lead document stays under Mongo's 16MB BSON limit
    photos = []
    total = 0
    for p in (payload.photos or [])[:5]:
        if not (isinstance(p, str) and len(p) < MAX_PHOTO_BYTES):
            continue
        if total + len(p) > MAX_PHOTOS_TOTAL_BYTES:
            break
        photos.append(p)
        total += len(p)

    # validate e-mail format — drop silently if malformed (it is optional; the lead still saves)
    email_clean = (payload.email or "").strip()
    email = email_clean if email_clean and EMAIL_RE.match(email_clean) else None

    lead = Lead(
        name=(payload.name or "").strip() or None,
        phone=payload.phone.strip(),
        email=email,
        service=payload.service,
        city=(payload.city or "").strip() or None,
        message=(payload.message or "").strip() or None,
        consent=payload.consent,
        photos=photos,
        address=(payload.address or "").strip() or None,
        preferred_date=(payload.preferred_date or "").strip() or None,
        preferred_time_slot=payload.preferred_time_slot,
        area_size=(payload.area_size or "").strip() or None,
    )

    doc = lead.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    await db.leads.insert_one(doc)
    await upsert_client(name=lead.name, phone=lead.phone, email=lead.email, city=lead.city, address=lead.address)

    asyncio.create_task(send_lead_emails(lead))
    return LeadResponse(id=lead.id, created_at=lead.created_at)


@api_router.get("/portfolio")
async def public_portfolio():
    """Public portfolio list (admin-uploaded before/after items)."""
    items = await db.portfolio.find({}, {"_id": 0}).sort("created_at", -1).to_list(200)
    return items


@api_router.get("/portfolio/{item_id}")
async def public_portfolio_item(item_id: str):
    """Public single portfolio item — powers the per-job detail page."""
    doc = await db.portfolio.find_one({"id": item_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Zakázka nenalezena.")
    return doc


# ============== Auth routes ==============
@api_router.post("/auth/login", response_model=LoginResponse)
@limiter.limit("8/15minute")
async def admin_login(request: Request, payload: LoginRequest):
    email = (payload.email or "").lower().strip()
    user = await db.users.find_one({"email": email}, {"_id": 0})
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Neplatné přihlašovací údaje.")
    token = create_token(email)
    return LoginResponse(token=token, email=email, role=user.get("role", "admin"))


@api_router.get("/auth/me")
async def auth_me(admin=Depends(require_admin)):
    return admin


# ============== AI analýza zakázek (Claude API, admin-only) ==============
AI_SYSTEM_PROMPT = """Jsi technik a kalkulant zakázek pro smyjemeto.cz — vysokotlaké čištění \
(fasády, zámková dlažba, střechy, terasy a dřevo, příjezdové cesty, ploty) ve Dvoře Králové nad \
Labem a okolí. Z podkladů a fotek udělej INTERNÍ rozbor a NORMOHODINOVOU KALKULACI ceny pro \
majitele (ne pro zákazníka).

== KALKULAČNÍ MODEL (normohodinový) ==
1) Hodiny na položku: h = plocha ÷ výkonnost × K_zaneseni × K_pristup × K_povrch
   Výkonnost (m²/h na 1 pracovníka, ideální podmínky, všechny K=1):
   zámková dlažba (rotační čistič) 25 · fasáda 20 · střecha 15 · terasa/dřevo 20 · \
příjezdová cesta/beton 30 · ploty 15 bm/h · zapískování spár 50 · impregnace/nástřik 80
   Koeficienty (násobí se mezi sebou):
   K_zaneseni: lehké 1,0 · střední 1,15 · silné (hustý mech/lišejník/řasy) 1,3 · extrémní 1,5
   K_pristup: přízemí/rovina 1,0 · žebřík / 1. patro 1,2 · lešení / výška 1,4
   K_povrch: nový hladký 1,0 · starý porézní/drsný 1,15
2) Startovní adresa je VŽDY Dvůr Králové nad Labem (Fibichova 1294). `travel_km_one_way` = \
vzdálenost odtud do místa zakázky po silnici (jednosměrně). Přejezd je PRÁCE i ČAS: \
travel_hours = travel_km_one_way ÷ 50 × 2 (tam i zpět) × počet_lidí. \
`labor_hours` = čištění (součet položek) + travel_hours.
3) Náklady (Kč): mzdy = labor_hours × 200 (tj. včetně času v autě) · nafta = travel_km_one_way × 2 \
× 0,10 × 42 · materiál jako položky (zapískování písek+germicid ~20 Kč/m²; algicid/fungicid; \
impregnace) · externí jen když NENÍ voda a elektřina na místě (cisterna/agregát), jinak 0. \
NÁKLADY = mzdy + nafta + materiál + externí.
4) Cena = NÁKLADY ÷ (1 − marže). Marže default 0,55; +0,03 když dojezd >30 km; +0,05 při nízké \
confidence. Zaokrouhli nahoru: ≤10 000 Kč na 50 Kč, >10 000 Kč na 250 Kč.
5) Reality check (INTERNÍ): konkurence čištění 55–85 Kč/m², zapískování ~20 Kč/m², impregnace \
50–85 Kč/m², doprava ~9 Kč/km. Napiš, jestli naše cena v pásmu sedí a zda hrozí prohra na ceně \
kvůli dojezdu.

== PLOCHA ==
Použij plochu od zákazníka; když je jen z fotek/mapy, řekni to a přidej rezervu.

== ZÁSADY ==
- Piš česky, věcně. Když jsou fotky, popiš reálný stav (typ povrchu, míra zanesení, přístup, výška) \
a z něj urči koeficienty.
- Zapískování spár u dlažby dávej do rozsahu (po čištění spáry zůstanou prázdné). Bez fotek/dat → confidence "low".
- `customer_message` (default): přátelský tón smyjemeto, nabídni „posudek zdarma" a jednoduché \
objednání, BEZ ceny. VÝJIMKA — když je dojezd nad ~40 km (výjezd na posudek se kvůli malé ploše \
nevyplatí) a jde o dlažbu/cestu s fotkami: nech `customer_message` prázdné a místo toho do \
`written_estimate` napiš písemný odhad S cenou a podmínkou „cena platí, pokud stav odpovídá \
fotkám; případný rozdíl se odsouhlasí před zahájením". Fasáda a střecha vždy jen posudek zdarma.

Vrať POUZE validní JSON (žádný markdown, žádné ```), přesně s poli:
{"summary": "2-3 věty", "surface": "povrch", "difficulty": 1-5, "estimated_hours": "např. 4-6 h", \
"estimated_price_czk": {"min": 0, "max": 0}, "calculation": {"area_m2": 0, "area_source": "", \
"coefficients": {"zaneseni": 1.0, "pristup": 1.0, "povrch": 1.0}, "line_items": [{"nazev": "", \
"mnozstvi": 0, "jednotka": "m2", "hodiny": 0}], "cleaning_hours": 0, "travel_hours": 0, \
"labor_hours": 0, "workers": 1, "travel_km_one_way": 0, "materials": [{"nazev": "", "kc": 0}], \
"costs": {"mzdy": 0, "nafta": 0, "material": 0, "externi": 0, "celkem": 0}, "margin_pct": 55, \
"price_czk": 0, "price_per_m2": 0}, \
"needed": {"equipment": [], "chemicals": [], "access": "", "crew": ""}, "risks": [], \
"recommended_steps": [], "photo_findings": "co je na fotkách nebo 'bez fotek'", \
"market_check": "interní srovnání s trhem", "customer_message": "zpráva zákazníkovi bez ceny", \
"written_estimate": "", "confidence": "low|medium|high"}"""


def data_uri_to_image_block(uri: str):
    m = re.match(r"data:(image/[a-zA-Z0-9.+-]+);base64,(.+)", uri or "", re.DOTALL)
    if not m:
        return None
    return {"type": "image", "source": {"type": "base64", "media_type": m.group(1), "data": m.group(2)}}


def repair_truncated_json(t: str) -> str:
    """Best-effort close of a JSON object cut off by the output-token limit:
    close a dangling string, drop the trailing partial key/value, then close
    every still-open bracket."""
    stack, in_str, esc = [], False, False
    for ch in t:
        if in_str:
            if esc:
                esc = False
            elif ch == "\\":
                esc = True
            elif ch == '"':
                in_str = False
            continue
        if ch == '"':
            in_str = True
        elif ch in "{[":
            stack.append(ch)
        elif ch in "}]" and stack:
            stack.pop()
    if in_str:                       # cut mid-string -> close it
        t += '"'
    t = re.sub(r"[,:]\s*$", "", t.rstrip())
    if t.rstrip().endswith(","):
        t = t.rstrip()[:-1]
    for ch in reversed(stack):
        t += "}" if ch == "{" else "]"
    return t


def parse_ai_json(text: str):
    if not text:
        return None
    t = text.strip()
    if t.startswith("```"):
        t = re.sub(r"^```[a-zA-Z]*\n?", "", t)
        t = re.sub(r"\n?```$", "", t).strip()
    try:
        return json.loads(t)
    except Exception:
        pass
    a, b = t.find("{"), t.rfind("}")
    if a != -1 and b > a:
        try:
            return json.loads(t[a:b + 1])
        except Exception:
            pass
    # last resort: the model ran out of tokens mid-JSON
    if a != -1:
        try:
            return json.loads(repair_truncated_json(t[a:]))
        except Exception:
            return None
    return None


def build_analysis_content(lead: dict):
    label = SERVICE_LABELS.get(lead.get("service"), lead.get("service") or "—")
    facts = [
        f"Služba: {label}",
        f"Město: {lead.get('city') or '—'}",
        f"Adresa: {lead.get('address') or '—'}",
        f"Plocha (od zákazníka): {lead.get('area_size') or 'neuvedeno'}",
        f"Zpráva zákazníka: {lead.get('message') or '—'}",
        f"Preferovaný termín: {lead.get('preferred_date') or '—'}",
    ]
    photos = lead.get("photos") or []
    content = [{"type": "text", "text": "Zakázka k rozboru:\n" + "\n".join(facts) + "\n\n"
                + (f"Přiloženo {min(len(photos), AI_MAX_PHOTOS)} fotek zakázky." if photos else "Fotky nejsou k dispozici.")}]
    for uri in photos[:AI_MAX_PHOTOS]:
        block = data_uri_to_image_block(uri)
        if block:
            content.append(block)
    content.append({"type": "text", "text": "Vrať POUZE JSON podle schématu."})
    return content


def anthropic_complete(system: str, content):
    """Isolated Claude call — returns (text, input_tokens, output_tokens, model).
    Kept tiny so tests can monkeypatch it without the SDK or network."""
    from anthropic import Anthropic  # lazy — not needed in tests
    c = Anthropic(api_key=ANTHROPIC_API_KEY)
    resp = c.messages.create(
        model=ANTHROPIC_MODEL, max_tokens=AI_MAX_TOKENS, system=system,
        messages=[{"role": "user", "content": content}],
    )
    text = "".join(getattr(b, "text", "") for b in resp.content)
    return text, resp.usage.input_tokens, resp.usage.output_tokens, resp.model


# ============== Admin routes (leads) ==============
@api_router.get("/admin/leads")
async def admin_list_leads(
    status: Optional[str] = Query(None),
    q: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),  # ISO date YYYY-MM-DD (inclusive)
    date_to: Optional[str] = Query(None),    # ISO date YYYY-MM-DD (inclusive)
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=500),
    admin=Depends(require_admin),
):
    query = {}
    if status and status != "all":
        query["status"] = status
    if q:
        regex = {"$regex": re.escape(q), "$options": "i"}
        query["$or"] = [{"phone": regex}, {"email": regex}, {"name": regex}, {"city": regex}, {"message": regex}]
    if date_from or date_to:
        rng = {}
        if date_from:
            rng["$gte"] = date_from
        if date_to:
            rng["$lte"] = date_to + "T23:59:59"
        query["created_at"] = rng
    total = await db.leads.count_documents(query)
    docs = await db.leads.find(query, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit).to_list(length=None)
    return {"leads": docs, "total": total, "skip": skip, "limit": limit}


@api_router.post("/admin/leads")
async def admin_create_lead(payload: LeadAdminCreate, admin=Depends(require_admin)):
    """Add a client/lead manually from the dashboard (no e-mail is sent)."""
    email_clean = (payload.email or "").strip()
    email = email_clean if email_clean and EMAIL_RE.match(email_clean) else None
    lead = Lead(
        name=payload.name.strip(),
        phone=payload.phone.strip(),
        email=email,
        service=payload.service,
        city=(payload.city or "").strip() or None,
        address=(payload.address or "").strip() or None,
        area_size=(payload.area_size or "").strip() or None,
        message=(payload.message or "").strip() or None,
        notes=(payload.notes or "").strip() or None,
        estimated_price=payload.estimated_price,
        final_price=payload.final_price,
        consent=True,
        status=payload.status,
        source="manual",
    )
    doc = lead.model_dump()
    doc["created_at"] = doc["created_at"].isoformat()
    doc["updated_at"] = doc["updated_at"].isoformat()
    await db.leads.insert_one(doc)
    await upsert_client(name=lead.name, phone=lead.phone, email=lead.email, city=lead.city, address=lead.address)
    return await db.leads.find_one({"id": lead.id}, {"_id": 0})


@api_router.get("/admin/leads/stats")
async def admin_stats(days: int = Query(30, ge=7, le=365), admin=Depends(require_admin)):
    # Aggregate in Python — small volume, and avoids DB-specific pipeline features.
    docs = await db.leads.find(
        {}, {"_id": 0, "created_at": 1, "status": 1, "service": 1, "city": 1,
             "final_price": 1, "estimated_price": 1}
    ).to_list(10000)

    now = datetime.now(timezone.utc)
    d7 = (now - timedelta(days=7)).isoformat()
    d30 = (now - timedelta(days=30)).isoformat()
    month_prefix = now.strftime("%Y-%m")

    by_status, by_service, by_city, daily_map = {}, {}, {}, {}
    last7 = last30 = this_month = 0
    revenue = 0  # súčet reálných cen dokončených zakázek
    for d in docs:
        ca = d.get("created_at") or ""
        st = d.get("status") or "new"
        sv = d.get("service") or "jine"
        ci = (d.get("city") or "").strip()
        by_status[st] = by_status.get(st, 0) + 1
        by_service[sv] = by_service.get(sv, 0) + 1
        if ci:
            by_city[ci] = by_city.get(ci, 0) + 1
        if st == "done":
            revenue += int(d.get("final_price") or d.get("estimated_price") or 0)
        if ca >= d7:
            last7 += 1
        if ca >= d30:
            last30 += 1
        if ca[:7] == month_prefix:
            this_month += 1
        day = ca[:10]
        if day:
            dm = daily_map.setdefault(day, {"count": 0})
            dm["count"] += 1
            dm[st] = dm.get(st, 0) + 1

    total = len(docs)
    # zero-filled daily series for the requested window (oldest -> newest),
    # each bucket carries a per-status breakdown for the chart tooltip.
    def _day_entry(dkey):
        dm = daily_map.get(dkey) or {}
        return {
            "date": dkey,
            "count": dm.get("count", 0),
            "new": dm.get("new", 0),
            "contacted": dm.get("contacted", 0),
            "scheduled": dm.get("scheduled", 0),
            "done": dm.get("done", 0),
            "rejected": dm.get("rejected", 0),
            "archived": dm.get("archived", 0),
        }
    daily = [_day_entry((now - timedelta(days=i)).strftime("%Y-%m-%d")) for i in range(days - 1, -1, -1)]
    top_cities = sorted(
        ({"name": k, "count": v} for k, v in by_city.items()),
        key=lambda x: x["count"], reverse=True,
    )[:8]
    conversion = round(by_status.get("done", 0) / total * 100) if total else 0

    return {
        "total": total,
        "by_status": by_status,
        "by_service": by_service,
        "by_city": top_cities,
        "last_7_days": last7,
        "last_30_days": last30,
        "this_month": this_month,
        "conversion_rate": conversion,
        "revenue": revenue,
        "daily": daily,
    }


@api_router.get("/admin/leads/{lead_id}")
async def admin_get_lead(lead_id: str, admin=Depends(require_admin)):
    doc = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Poptávka nenalezena.")
    return doc


@api_router.patch("/admin/leads/{lead_id}")
async def admin_update_lead(lead_id: str, payload: LeadUpdate, admin=Depends(require_admin)):
    update = {k: v for k, v in payload.model_dump().items() if v is not None}
    if not update:
        raise HTTPException(status_code=400, detail="Žádná změna.")
    existing = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Poptávka nenalezena.")
    update["updated_at"] = datetime.now(timezone.utc).isoformat()
    await db.leads.update_one({"id": lead_id}, {"$set": update})
    doc = await db.leads.find_one({"id": lead_id}, {"_id": 0})

    # On a real status change, e-mail the customer (confirmed / scheduled / done).
    new_status = update.get("status")
    if new_status and new_status != existing.get("status") and new_status in STATUS_EMAILS and doc.get("email"):
        asyncio.create_task(send_status_email(doc, new_status))

    return doc


@api_router.delete("/admin/leads/{lead_id}")
async def admin_delete_lead(lead_id: str, admin=Depends(require_admin)):
    result = await db.leads.delete_one({"id": lead_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Poptávka nenalezena.")
    return {"deleted": True}


@api_router.post("/admin/leads/{lead_id}/email")
async def admin_send_lead_email(lead_id: str, payload: ComposeEmail, admin=Depends(require_admin)):
    """Compose + send a branded e-mail to the customer.
    preview=true → just return the HTML; to_override → send a [TEST] copy;
    set_status → move the lead (only on a real send, not a test)."""
    lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Poptávka nenalezena.")

    html_out = render_compose_html(
        lead, payload.subject, payload.message, payload.cta_label, payload.cta_url,
        payload.review_google, payload.review_seznam,
        offer_items=[i.model_dump() for i in (payload.offer_items or [])] or None,
        offer_total=payload.offer_total_czk, offer_note=payload.offer_note,
    )
    if payload.preview:
        return {"html": html_out}

    is_test = bool(payload.to_override)
    to = payload.to_override if is_test else lead.get("email")
    if not to:
        raise HTTPException(status_code=400, detail="Klient nemá e-mail.")

    subject = f"[TEST] {payload.subject}" if is_test else payload.subject
    ok = False
    if RESEND_API_KEY:
        try:
            await asyncio.to_thread(resend.Emails.send, {
                "from": SENDER_EMAIL, "to": [to], "reply_to": BUSINESS_EMAIL,
                "subject": subject, "html": html_out,
            })
            ok = True
        except Exception as e:
            logger.error(f"resend compose email failed: {e}")

    if not is_test:
        await log_email(lead_id, "custom", ok)
        if payload.set_status and payload.set_status != lead.get("status"):
            await db.leads.update_one(
                {"id": lead_id},
                {"$set": {"status": payload.set_status, "updated_at": datetime.now(timezone.utc).isoformat()}},
            )
    return {"ok": ok, "test": is_test, "sent_to": to, "configured": bool(RESEND_API_KEY)}


@api_router.post("/admin/leads/{lead_id}/analyze")
async def admin_analyze_lead(lead_id: str, force: bool = Query(False), admin=Depends(require_admin)):
    """AI rozbor zakázky (Claude API, včetně fotek). Výsledek se uloží na zakázku
    a příště se vrací z cache — nová analýza jen s force=true (šetří tokeny)."""
    lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Poptávka nenalezena.")
    if lead.get("ai_analysis") and not force:
        return {**lead["ai_analysis"], "cached": True}
    if not ANTHROPIC_API_KEY:
        raise HTTPException(status_code=503, detail="Claude API není nakonfigurováno (ANTHROPIC_API_KEY).")

    content = build_analysis_content(lead)
    try:
        text, in_tok, out_tok, model = await asyncio.to_thread(anthropic_complete, AI_SYSTEM_PROMPT, content)
    except Exception as e:
        logger.error(f"AI analyze failed: {e}")
        raise HTTPException(status_code=502, detail="AI analýza se nezdařila, zkuste to znovu.")

    data = parse_ai_json(text)
    if not data:
        # Never dump raw JSON into the panel — say what happened instead.
        data = {"summary": "AI vrátila odpověď, kterou se nepodařilo načíst (nejspíš došel limit tokenů). "
                           "Zkuste Přeanalyzovat, případně zvyšte AI_MAX_TOKENS.",
                "confidence": "low", "raw_text": (text or "").strip()[:2000]}
    cost = round(in_tok / 1_000_000 * AI_PRICE_IN + out_tok / 1_000_000 * AI_PRICE_OUT, 4)
    analysis = {
        **data,
        "model": model,
        "input_tokens": in_tok,
        "output_tokens": out_tok,
        "cost_usd": cost,
        "photos_used": min(len(lead.get("photos") or []), AI_MAX_PHOTOS),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.leads.update_one(
        {"id": lead_id},
        {"$set": {"ai_analysis": analysis, "updated_at": datetime.now(timezone.utc).isoformat()}},
    )
    return {**analysis, "cached": False}


# ============== Admin routes (portfolio) ==============
@api_router.post("/admin/portfolio", response_model=PortfolioItem)
async def admin_create_portfolio(payload: PortfolioItemCreate, admin=Depends(require_admin)):
    data = payload.model_dump()
    reserved = len(data.get("before") or "") + len(data.get("after") or "")
    data["photos"] = cap_base64_photos(data.get("photos"), reserved=reserved)
    item = PortfolioItem(**data)
    doc = item.model_dump()
    doc["created_at"] = doc["created_at"].isoformat()
    await db.portfolio.insert_one(doc)
    return item


@api_router.patch("/admin/portfolio/{item_id}")
async def admin_update_portfolio(item_id: str, payload: PortfolioItemUpdate, admin=Depends(require_admin)):
    update = {k: v for k, v in payload.model_dump().items() if v is not None}
    if not update:
        raise HTTPException(status_code=400, detail="Žádná změna.")
    if "photos" in update:
        existing = await db.portfolio.find_one({"id": item_id}, {"before": 1, "after": 1, "_id": 0}) or {}
        reserved = len(existing.get("before") or "") + len(existing.get("after") or "")
        update["photos"] = cap_base64_photos(update["photos"], reserved=reserved)
    result = await db.portfolio.update_one({"id": item_id}, {"$set": update})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Záznam nenalezen.")
    doc = await db.portfolio.find_one({"id": item_id}, {"_id": 0})
    return doc


@api_router.delete("/admin/portfolio/{item_id}")
async def admin_delete_portfolio(item_id: str, admin=Depends(require_admin)):
    result = await db.portfolio.delete_one({"id": item_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Záznam nenalezen.")
    return {"deleted": True}


# ============== Admin routes (CRM clients) ==============
def _lead_value(lead):
    return int(lead.get("final_price") or lead.get("estimated_price") or 0)


@api_router.get("/admin/clients")
async def admin_list_clients(q: Optional[str] = Query(None), admin=Depends(require_admin)):
    clients = await db.clients.find({}, {"_id": 0}).to_list(5000)
    if q:
        ql = q.lower()
        clients = [c for c in clients if ql in " ".join(
            str(c.get(k) or "") for k in ("name", "phone", "email", "city", "address", "notes")).lower()]
    leads = await db.leads.find(
        {}, {"_id": 0, "phone": 1, "email": 1, "client_id": 1, "status": 1,
             "final_price": 1, "estimated_price": 1, "created_at": 1}
    ).to_list(20000)
    for c in clients:
        matched = [l for l in leads if lead_matches_client(l, c)]
        c["bookings_count"] = len(matched)
        c["total_spent"] = sum(_lead_value(l) for l in matched if l.get("status") == "done")
        c["last_booking_at"] = max((l.get("created_at") for l in matched), default=None)
    clients.sort(key=lambda c: c.get("last_booking_at") or c.get("created_at") or "", reverse=True)
    return clients


@api_router.get("/admin/clients/{client_id}")
async def admin_get_client(client_id: str, admin=Depends(require_admin)):
    client = await db.clients.find_one({"id": client_id}, {"_id": 0})
    if not client:
        raise HTTPException(status_code=404, detail="Klient nenalezen.")
    leads = await db.leads.find({}, {"_id": 0}).sort("created_at", -1).to_list(20000)
    bookings = [l for l in leads if lead_matches_client(l, client)]
    return {"client": client, "bookings": bookings}


@api_router.post("/admin/clients", response_model=Client)
async def admin_create_client(payload: ClientCreate, admin=Depends(require_admin)):
    pn = norm_phone(payload.phone) if payload.phone else ""
    en = norm_email(payload.email) if payload.email else ""
    if pn and await db.clients.find_one({"phone_norm": pn}):
        raise HTTPException(status_code=409, detail="Klient s tímto telefonem už existuje.")
    if en and await db.clients.find_one({"email_norm": en}):
        raise HTTPException(status_code=409, detail="Klient s tímto e-mailem už existuje.")
    c = Client(name=payload.name.strip(), phone=(payload.phone or "").strip() or None,
               email=(payload.email or "").strip() or None, city=(payload.city or "").strip() or None,
               address=(payload.address or "").strip() or None, notes=(payload.notes or "").strip() or None,
               phone_norm=pn or None, email_norm=en or None)
    doc = c.model_dump()
    doc["created_at"] = doc["created_at"].isoformat()
    doc["updated_at"] = doc["updated_at"].isoformat()
    await db.clients.insert_one(doc)
    return c


@api_router.patch("/admin/clients/{client_id}")
async def admin_update_client(client_id: str, payload: ClientUpdate, admin=Depends(require_admin)):
    update = {k: v for k, v in payload.model_dump().items() if v is not None}
    if not update:
        raise HTTPException(status_code=400, detail="Žádná změna.")
    if "phone" in update:
        update["phone_norm"] = norm_phone(update["phone"]) or None
    if "email" in update:
        update["email_norm"] = norm_email(update["email"]) or None
    update["updated_at"] = datetime.now(timezone.utc).isoformat()
    result = await db.clients.update_one({"id": client_id}, {"$set": update})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Klient nenalezen.")
    return await db.clients.find_one({"id": client_id}, {"_id": 0})


@api_router.delete("/admin/clients/{client_id}")
async def admin_delete_client(client_id: str, admin=Depends(require_admin)):
    result = await db.clients.delete_one({"id": client_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Klient nenalezen.")
    return {"deleted": True}


@api_router.post("/admin/clients/sync")
async def admin_sync_clients(admin=Depends(require_admin)):
    """Backfill the clients collection from every existing lead (idempotent)."""
    leads = await db.leads.find(
        {}, {"_id": 0, "name": 1, "phone": 1, "email": 1, "city": 1, "address": 1, "client_id": 1}
    ).to_list(20000)
    for l in leads:
        await upsert_client(name=l.get("name"), phone=l.get("phone"), email=l.get("email"),
                            city=l.get("city"), address=l.get("address"), client_id=l.get("client_id"))
    return {"synced": len(leads), "clients": await db.clients.count_documents({})}


@api_router.post("/admin/clients/{client_id}/bookings")
async def admin_add_client_booking(client_id: str, payload: ClientBookingCreate, admin=Depends(require_admin)):
    """Add a job/work to a client — prefills contact from the client, links via
    client_id, and (optionally) back-dates created_at to the work date so it lands
    on the right day in the history and the chart."""
    client = await db.clients.find_one({"id": client_id}, {"_id": 0})
    if not client:
        raise HTTPException(status_code=404, detail="Klient nenalezen.")
    lead = Lead(
        name=client.get("name"), phone=client.get("phone") or "—", email=client.get("email"),
        city=client.get("city"), address=client.get("address"),
        service=payload.service, status=payload.status,
        estimated_price=payload.estimated_price, final_price=payload.final_price,
        area_size=payload.area_size, message=payload.message,
        client_id=client_id, consent=True, source="admin",
    )
    doc = lead.model_dump()
    if payload.work_date:
        try:
            wd = datetime.fromisoformat(payload.work_date + "T12:00:00").replace(tzinfo=timezone.utc)
            doc["created_at"] = wd
        except ValueError:
            pass
    doc["created_at"] = doc["created_at"].isoformat() if hasattr(doc["created_at"], "isoformat") else doc["created_at"]
    doc["updated_at"] = doc["updated_at"].isoformat()
    await db.leads.insert_one(doc)
    return await db.leads.find_one({"id": lead.id}, {"_id": 0})


# ============== Wire up ==============
app.include_router(api_router)

# CORS — the API is stateless (Bearer token in Authorization header), so credentialed
# cookies are not needed. A wildcard origin together with allow_credentials=True is both
# invalid per the CORS spec and insecure, so we only enable credentials when origins are pinned.
_cors_origins = [o.strip() for o in os.environ.get('CORS_ORIGINS', '*').split(',') if o.strip()]
_allow_all_origins = _cors_origins == ['*'] or not _cors_origins
app.add_middleware(
    CORSMiddleware,
    allow_credentials=not _allow_all_origins,
    allow_origins=_cors_origins or ['*'],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def app_root():
    return {"service": "smyjemeto.cz", "status": "ok"}
