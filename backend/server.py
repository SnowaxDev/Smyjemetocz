from fastapi import FastAPI, APIRouter, HTTPException, Request
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import asyncio
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Literal
import uuid
from datetime import datetime, timezone
import resend

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Resend
RESEND_API_KEY = os.environ.get('RESEND_API_KEY', '')
SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'onboarding@resend.dev')
BUSINESS_EMAIL = os.environ.get('BUSINESS_EMAIL', 'info@smyjemeto.cz')
resend.api_key = RESEND_API_KEY

app = FastAPI(title="smyjemeto.cz API")
api_router = APIRouter(prefix="/api")

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


# ====== Models ======
ServiceLiteral = Literal['fasada', 'dlazba', 'strecha', 'terasa', 'cesta', 'ploty', 'jine']

SERVICE_LABELS = {
    'fasada': 'Fasáda',
    'dlazba': 'Zámková dlažba',
    'strecha': 'Střecha',
    'terasa': 'Terasa / dřevo',
    'cesta': 'Příjezdová cesta',
    'ploty': 'Ploty a brány',
    'jine': 'Jiné',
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
    # anti-spam
    website: Optional[str] = ""  # honeypot
    started_at: Optional[int] = None  # epoch ms


class Lead(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: Optional[str] = None
    phone: str
    email: Optional[str] = None
    service: str
    city: Optional[str] = None
    message: Optional[str] = None
    consent: bool
    source: str = "web"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class LeadResponse(BaseModel):
    id: str
    created_at: datetime
    status: str = "ok"


# ====== Email helpers ======
def render_lead_email_html(lead: Lead) -> str:
    label = SERVICE_LABELS.get(lead.service, lead.service)
    rows = [
        ("Jméno", lead.name or "—"),
        ("Telefon", lead.phone),
        ("E-mail", lead.email or "—"),
        ("Služba", label),
        ("Město", lead.city or "—"),
        ("Zpráva", lead.message or "—"),
        ("Souhlas s GDPR", "Ano" if lead.consent else "Ne"),
        ("Čas", lead.created_at.strftime("%d.%m.%Y %H:%M")),
    ]
    rows_html = "".join(
        f"<tr><td style='padding:8px 12px;color:#5D7488;font-size:13px;border-bottom:1px solid #E8EEF2;width:140px'>{k}</td>"
        f"<td style='padding:8px 12px;color:#0A1F33;font-size:14px;border-bottom:1px solid #E8EEF2'>{v}</td></tr>"
        for k, v in rows
    )
    return f"""
<!doctype html>
<html><body style="margin:0;background:#E8EEF2;font-family:Inter,Arial,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#E8EEF2;padding:32px 0">
  <tr><td align="center">
    <table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:24px;overflow:hidden;box-shadow:0 6px 24px rgba(10,31,51,0.08)">
      <tr><td style="background:linear-gradient(135deg,#0099DB,#22D3EE);padding:28px 32px">
        <h1 style="margin:0;color:#fff;font-family:Montserrat,Arial,sans-serif;font-size:22px;font-weight:800">Nová poptávka — smyjemeto.cz</h1>
        <p style="margin:6px 0 0;color:rgba(255,255,255,0.9);font-size:14px">Někdo si vyžádal bezplatný posudek.</p>
      </td></tr>
      <tr><td style="padding:24px 32px">
        <table width="100%" cellpadding="0" cellspacing="0">{rows_html}</table>
      </td></tr>
      <tr><td style="padding:0 32px 28px"><a href="tel:{lead.phone}" style="display:inline-block;background:#0099DB;color:#fff;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:600;font-family:Montserrat,Arial,sans-serif">Zavolat zpět</a></td></tr>
      <tr><td style="background:#0A1F33;padding:18px 32px;color:#E8EEF2;font-size:12px">smyjemeto.cz · vysokotlaké čištění · Dvůr Králové n. L.</td></tr>
    </table>
  </td></tr>
</table></body></html>"""


async def send_lead_emails(lead: Lead):
    if not RESEND_API_KEY:
        logger.warning("RESEND_API_KEY missing — skip emails")
        return
    html = render_lead_email_html(lead)
    label = SERVICE_LABELS.get(lead.service, lead.service)
    params_business = {
        "from": SENDER_EMAIL,
        "to": [BUSINESS_EMAIL],
        "subject": f"Nová poptávka — {label} ({lead.phone})",
        "html": html,
    }
    try:
        await asyncio.to_thread(resend.Emails.send, params_business)
    except Exception as e:
        logger.error(f"resend business email failed: {e}")

    if lead.email:
        try:
            confirm_html = f"""
            <div style="font-family:Inter,Arial,sans-serif;background:#E8EEF2;padding:32px">
              <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:24px;overflow:hidden;box-shadow:0 6px 24px rgba(10,31,51,.08)">
                <div style="background:linear-gradient(135deg,#0099DB,#22D3EE);padding:28px;color:#fff">
                  <h2 style="margin:0;font-family:Montserrat,Arial,sans-serif;font-size:22px">Děkujeme, ozveme se vám!</h2>
                </div>
                <div style="padding:24px;color:#0A1F33">
                  <p style="margin:0 0 12px">Dobrý den{(' ' + lead.name) if lead.name else ''},</p>
                  <p style="margin:0 0 12px">přijali jsme vaši poptávku na <b>{label}</b>. Brzy se vám ozveme na číslo <b>{lead.phone}</b> a domluvíme bezplatný posudek.</p>
                  <p style="margin:0;color:#5D7488;font-size:13px">Tým smyjemeto.cz</p>
                </div>
              </div>
            </div>"""
            await asyncio.to_thread(resend.Emails.send, {
                "from": SENDER_EMAIL,
                "to": [lead.email],
                "subject": "Děkujeme za poptávku — smyjemeto.cz",
                "html": confirm_html,
            })
        except Exception as e:
            logger.error(f"resend confirm email failed: {e}")


# ====== Routes ======
@api_router.get("/")
async def root():
    return {"service": "smyjemeto.cz", "status": "ok"}


@api_router.get("/health")
async def health():
    return {"status": "healthy", "time": datetime.now(timezone.utc).isoformat()}


@api_router.post("/lead", response_model=LeadResponse)
async def create_lead(payload: LeadCreate, request: Request):
    # honeypot
    if payload.website and payload.website.strip():
        logger.warning("honeypot triggered")
        # pretend success to bots
        return LeadResponse(id=str(uuid.uuid4()), created_at=datetime.now(timezone.utc))

    # timing trap: form must take >= 1.2s
    if payload.started_at:
        now_ms = int(datetime.now(timezone.utc).timestamp() * 1000)
        if now_ms - payload.started_at < 1200:
            logger.warning("submission too fast — possible bot")

    if not payload.consent:
        raise HTTPException(status_code=400, detail="Bez souhlasu se zpracováním nelze odeslat.")

    lead = Lead(
        name=(payload.name or "").strip() or None,
        phone=payload.phone.strip(),
        email=(payload.email or "").strip() or None,
        service=payload.service,
        city=(payload.city or "").strip() or None,
        message=(payload.message or "").strip() or None,
        consent=payload.consent,
    )

    # store
    doc = lead.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.leads.insert_one(doc)

    # send emails async (don't block response)
    asyncio.create_task(send_lead_emails(lead))

    return LeadResponse(id=lead.id, created_at=lead.created_at)


@api_router.get("/leads")
async def list_leads(limit: int = 50):
    """Admin endpoint — list recent leads."""
    docs = await db.leads.find({}, {"_id": 0}).sort("created_at", -1).to_list(limit)
    return docs


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
