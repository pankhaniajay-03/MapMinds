from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import json
import re
import uuid
import bcrypt
import jwt
import httpx
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone, timedelta
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ['JWT_SECRET']
EMERGENT_LLM_KEY = os.environ['EMERGENT_LLM_KEY']

app = FastAPI(title="Traveloop API")
api_router = APIRouter(prefix="/api")


# ============== MODELS ==============
class RegisterReq(BaseModel):
    email: EmailStr
    password: str
    name: str

class LoginReq(BaseModel):
    email: EmailStr
    password: str

class SessionReq(BaseModel):
    session_id: str

class User(BaseModel):
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    created_at: datetime

class Activity(BaseModel):
    id: str = Field(default_factory=lambda: f"act_{uuid.uuid4().hex[:8]}")
    time: str = ""
    title: str
    description: str = ""
    location: str = ""
    cost: float = 0

class Day(BaseModel):
    id: str = Field(default_factory=lambda: f"day_{uuid.uuid4().hex[:8]}")
    day_number: int
    date: Optional[str] = None
    title: str = ""
    activities: List[Activity] = []

class BudgetItem(BaseModel):
    id: str = Field(default_factory=lambda: f"bi_{uuid.uuid4().hex[:8]}")
    category: str  # transport / lodging / food / activities / shopping / misc
    label: str
    amount: float

class TripCreate(BaseModel):
    title: str
    destination: str
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    days_count: int = 5
    interests: List[str] = []
    budget_total: float = 0
    cover_image: Optional[str] = None

class TripUpdate(BaseModel):
    title: Optional[str] = None
    destination: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    days_count: Optional[int] = None
    interests: Optional[List[str]] = None
    budget_total: Optional[float] = None
    cover_image: Optional[str] = None
    days: Optional[List[Day]] = None
    budget_items: Optional[List[BudgetItem]] = None
    notes: Optional[str] = None

class Trip(BaseModel):
    trip_id: str
    user_id: str
    title: str
    destination: str
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    days_count: int
    interests: List[str] = []
    budget_total: float = 0
    cover_image: Optional[str] = None
    days: List[Day] = []
    budget_items: List[BudgetItem] = []
    notes: str = ""
    created_at: datetime
    updated_at: datetime

class GenerateItineraryReq(BaseModel):
    travel_style: Optional[str] = "balanced"  # relaxed / balanced / packed


# ============== AUTH HELPERS ==============
def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()

def verify_password(pw: str, h: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), h.encode())
    except Exception:
        return False

def create_jwt_token(user_id: str) -> str:
    payload = {"user_id": user_id, "exp": datetime.now(timezone.utc) + timedelta(days=7)}
    return jwt.encode(payload, JWT_SECRET, algorithm="HS256")

async def create_session(user_id: str, source: str = "jwt") -> str:
    token = f"sess_{uuid.uuid4().hex}{uuid.uuid4().hex[:8]}"
    await db.user_sessions.insert_one({
        "session_token": token,
        "user_id": user_id,
        "source": source,
        "expires_at": datetime.now(timezone.utc) + timedelta(days=7),
        "created_at": datetime.now(timezone.utc),
    })
    return token

async def get_current_user(request: Request) -> User:
    token = request.cookies.get("session_token")
    if not token:
        auth = request.headers.get("authorization", "")
        if auth.lower().startswith("bearer "):
            token = auth.split(" ", 1)[1].strip()
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")

    # Try DB session first (Google + JWT-issued sessions)
    sess = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if sess:
        expires_at = sess["expires_at"]
        if isinstance(expires_at, str):
            expires_at = datetime.fromisoformat(expires_at)
        if expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        if expires_at < datetime.now(timezone.utc):
            raise HTTPException(status_code=401, detail="Session expired")
        user_doc = await db.users.find_one({"user_id": sess["user_id"]}, {"_id": 0, "password_hash": 0})
        if not user_doc:
            raise HTTPException(status_code=401, detail="User not found")
        return User(**user_doc)

    # Fallback: JWT
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
        user_doc = await db.users.find_one({"user_id": payload["user_id"]}, {"_id": 0, "password_hash": 0})
        if not user_doc:
            raise HTTPException(status_code=401, detail="User not found")
        return User(**user_doc)
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid token")


# ============== AUTH ROUTES ==============
@api_router.post("/auth/register")
async def register(req: RegisterReq):
    existing = await db.users.find_one({"email": req.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    user_doc = {
        "user_id": user_id,
        "email": req.email.lower(),
        "name": req.name,
        "picture": None,
        "password_hash": hash_password(req.password),
        "created_at": datetime.now(timezone.utc),
        "auth_source": "email",
    }
    await db.users.insert_one(user_doc)
    token = await create_session(user_id, source="jwt")
    return {
        "token": token,
        "user": {"user_id": user_id, "email": req.email.lower(), "name": req.name, "picture": None},
    }

@api_router.post("/auth/login")
async def login(req: LoginReq):
    user = await db.users.find_one({"email": req.email.lower()}, {"_id": 0})
    if not user or not user.get("password_hash") or not verify_password(req.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = await create_session(user["user_id"], source="jwt")
    return {
        "token": token,
        "user": {
            "user_id": user["user_id"],
            "email": user["email"],
            "name": user["name"],
            "picture": user.get("picture"),
        },
    }

@api_router.post("/auth/session")
async def auth_session(req: SessionReq, response: Response):
    # REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    async with httpx.AsyncClient(timeout=15.0) as http:
        r = await http.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": req.session_id},
        )
        if r.status_code != 200:
            raise HTTPException(status_code=401, detail="Invalid session_id")
        data = r.json()

    email = data["email"].lower()
    name = data.get("name") or email.split("@")[0]
    picture = data.get("picture")
    session_token = data["session_token"]

    user = await db.users.find_one({"email": email}, {"_id": 0})
    if user:
        user_id = user["user_id"]
        await db.users.update_one({"user_id": user_id}, {"$set": {"name": name, "picture": picture}})
    else:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        await db.users.insert_one({
            "user_id": user_id,
            "email": email,
            "name": name,
            "picture": picture,
            "password_hash": None,
            "created_at": datetime.now(timezone.utc),
            "auth_source": "google",
        })

    await db.user_sessions.insert_one({
        "session_token": session_token,
        "user_id": user_id,
        "source": "google",
        "expires_at": datetime.now(timezone.utc) + timedelta(days=7),
        "created_at": datetime.now(timezone.utc),
    })

    response.set_cookie(
        key="session_token",
        value=session_token,
        max_age=60 * 60 * 24 * 7,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
    )
    return {
        "user": {"user_id": user_id, "email": email, "name": name, "picture": picture},
        "token": session_token,
    }

@api_router.get("/auth/me")
async def auth_me(user: User = Depends(get_current_user)):
    return user.model_dump()

@api_router.post("/auth/logout")
async def logout(request: Request, response: Response):
    token = request.cookies.get("session_token")
    if not token:
        auth = request.headers.get("authorization", "")
        if auth.lower().startswith("bearer "):
            token = auth.split(" ", 1)[1].strip()
    if token:
        await db.user_sessions.delete_one({"session_token": token})
    response.delete_cookie("session_token", path="/")
    return {"ok": True}


# ============== DESTINATIONS ==============
DESTINATIONS = [
    {"id": "paris", "name": "Paris", "country": "France", "lat": 48.8566, "lng": 2.3522, "tagline": "City of light & love",
     "image": "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=1200&q=80",
     "tags": ["culture", "food", "romance"], "best_season": "Spring"},
    {"id": "tokyo", "name": "Tokyo", "country": "Japan", "lat": 35.6762, "lng": 139.6503, "tagline": "Neon-lit megacity",
     "image": "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=1200&q=80",
     "tags": ["food", "tech", "culture"], "best_season": "Spring/Fall"},
    {"id": "bali", "name": "Bali", "country": "Indonesia", "lat": -8.3405, "lng": 115.0920, "tagline": "Island of the gods",
     "image": "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=1200&q=80",
     "tags": ["beach", "wellness", "nature"], "best_season": "May–Sep"},
    {"id": "iceland", "name": "Reykjavik", "country": "Iceland", "lat": 64.1466, "lng": -21.9426, "tagline": "Land of fire & ice",
     "image": "https://images.unsplash.com/photo-1504829857797-ddff29c27927?w=1200&q=80",
     "tags": ["nature", "adventure"], "best_season": "Jun–Aug"},
    {"id": "nyc", "name": "New York", "country": "USA", "lat": 40.7128, "lng": -74.0060, "tagline": "The city that never sleeps",
     "image": "https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=1200&q=80",
     "tags": ["culture", "food", "shopping"], "best_season": "Spring/Fall"},
    {"id": "santorini", "name": "Santorini", "country": "Greece", "lat": 36.3932, "lng": 25.4615, "tagline": "Whitewashed cliffs",
     "image": "https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?w=1200&q=80",
     "tags": ["beach", "romance"], "best_season": "May–Oct"},
    {"id": "marrakech", "name": "Marrakech", "country": "Morocco", "lat": 31.6295, "lng": -7.9811, "tagline": "Spice-soaked souks",
     "image": "https://images.unsplash.com/photo-1539020140153-e479b8c22e70?w=1200&q=80",
     "tags": ["culture", "food"], "best_season": "Mar–May"},
    {"id": "capetown", "name": "Cape Town", "country": "South Africa", "lat": -33.9249, "lng": 18.4241, "tagline": "Where mountains meet ocean",
     "image": "https://images.unsplash.com/photo-1580060839134-75a5edca2e99?w=1200&q=80",
     "tags": ["nature", "adventure"], "best_season": "Nov–Mar"},
    {"id": "sydney", "name": "Sydney", "country": "Australia", "lat": -33.8688, "lng": 151.2093, "tagline": "Harbor city under the sun",
     "image": "https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?w=1200&q=80",
     "tags": ["beach", "nature"], "best_season": "Sep–Nov"},
    {"id": "rio", "name": "Rio de Janeiro", "country": "Brazil", "lat": -22.9068, "lng": -43.1729, "tagline": "Carnival of colors",
     "image": "https://images.unsplash.com/photo-1483729558449-99ef09a8c325?w=1200&q=80",
     "tags": ["beach", "culture"], "best_season": "Dec–Mar"},
    {"id": "kyoto", "name": "Kyoto", "country": "Japan", "lat": 35.0116, "lng": 135.7681, "tagline": "Temples & cherry blossoms",
     "image": "https://images.unsplash.com/photo-1493997181344-712f2f19d87a?w=1200&q=80",
     "tags": ["culture", "nature"], "best_season": "Mar–May"},
    {"id": "barcelona", "name": "Barcelona", "country": "Spain", "lat": 41.3851, "lng": 2.1734, "tagline": "Gaudí's playground",
     "image": "https://images.unsplash.com/photo-1583422409516-2895a77efded?w=1200&q=80",
     "tags": ["culture", "food", "beach"], "best_season": "May–Sep"},
]

@api_router.get("/destinations")
async def get_destinations():
    return DESTINATIONS


# ============== TRIPS ==============
def trip_doc_to_model(doc: dict) -> Trip:
    if isinstance(doc.get("created_at"), str):
        doc["created_at"] = datetime.fromisoformat(doc["created_at"])
    if isinstance(doc.get("updated_at"), str):
        doc["updated_at"] = datetime.fromisoformat(doc["updated_at"])
    return Trip(**doc)

@api_router.post("/trips")
async def create_trip(req: TripCreate, user: User = Depends(get_current_user)):
    trip_id = f"trip_{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc)
    days = [Day(day_number=i + 1, title=f"Day {i + 1}").model_dump() for i in range(max(1, req.days_count))]
    doc = {
        "trip_id": trip_id,
        "user_id": user.user_id,
        "title": req.title,
        "destination": req.destination,
        "start_date": req.start_date,
        "end_date": req.end_date,
        "days_count": req.days_count,
        "interests": req.interests,
        "budget_total": req.budget_total,
        "cover_image": req.cover_image,
        "days": days,
        "budget_items": [],
        "notes": "",
        "created_at": now.isoformat(),
        "updated_at": now.isoformat(),
    }
    await db.trips.insert_one(doc)
    doc.pop("_id", None)
    return trip_doc_to_model(doc).model_dump()

@api_router.get("/trips")
async def list_trips(user: User = Depends(get_current_user)):
    docs = await db.trips.find({"user_id": user.user_id}, {"_id": 0}).sort("created_at", -1).to_list(200)
    return [trip_doc_to_model(d).model_dump() for d in docs]

@api_router.get("/trips/{trip_id}")
async def get_trip(trip_id: str, user: User = Depends(get_current_user)):
    doc = await db.trips.find_one({"trip_id": trip_id, "user_id": user.user_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Trip not found")
    return trip_doc_to_model(doc).model_dump()

@api_router.put("/trips/{trip_id}")
async def update_trip(trip_id: str, req: TripUpdate, user: User = Depends(get_current_user)):
    update = {k: v for k, v in req.model_dump(exclude_unset=True).items() if v is not None}
    if "days" in update:
        update["days"] = [d if isinstance(d, dict) else d.model_dump() for d in update["days"]]
    if "budget_items" in update:
        update["budget_items"] = [b if isinstance(b, dict) else b.model_dump() for b in update["budget_items"]]
    update["updated_at"] = datetime.now(timezone.utc).isoformat()
    res = await db.trips.update_one({"trip_id": trip_id, "user_id": user.user_id}, {"$set": update})
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Trip not found")
    doc = await db.trips.find_one({"trip_id": trip_id}, {"_id": 0})
    return trip_doc_to_model(doc).model_dump()

@api_router.delete("/trips/{trip_id}")
async def delete_trip(trip_id: str, user: User = Depends(get_current_user)):
    res = await db.trips.delete_one({"trip_id": trip_id, "user_id": user.user_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Trip not found")
    return {"ok": True}


# ============== AI ITINERARY ==============
@api_router.post("/trips/{trip_id}/generate")
async def generate_itinerary(trip_id: str, req: GenerateItineraryReq, user: User = Depends(get_current_user)):
    trip = await db.trips.find_one({"trip_id": trip_id, "user_id": user.user_id}, {"_id": 0})
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")

    interests_str = ", ".join(trip.get("interests") or []) or "general sightseeing"
    days_count = trip.get("days_count", 5)
    destination = trip["destination"]
    style = req.travel_style or "balanced"

    system_msg = (
        "You are a world-class travel planner. You output ONLY valid JSON, no markdown, no commentary. "
        "Generate a realistic, locally-authentic day-by-day itinerary."
    )
    schema_hint = """
Return JSON exactly in this shape:
{
  "days": [
    {
      "day_number": 1,
      "title": "Short evocative title",
      "activities": [
        {"time": "09:00", "title": "Activity name", "description": "1-2 sentence description", "location": "Place name", "cost": 25}
      ]
    }
  ],
  "budget_items": [
    {"category": "lodging", "label": "Hotel for X nights", "amount": 600},
    {"category": "transport", "label": "Flights", "amount": 800},
    {"category": "food", "label": "Daily meals", "amount": 300},
    {"category": "activities", "label": "Tours & entries", "amount": 200}
  ]
}
Categories must be one of: transport, lodging, food, activities, shopping, misc.
Each day must have 4-6 activities (morning, lunch, afternoon, evening).
"""
    prompt = (
        f"Plan a {days_count}-day trip to {destination}.\n"
        f"Traveler interests: {interests_str}.\n"
        f"Travel pace: {style} (relaxed = 3 activities/day, balanced = 4-5, packed = 6).\n"
        f"{schema_hint}"
    )

    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"itinerary_{trip_id}",
            system_message=system_msg,
        ).with_model("anthropic", "claude-sonnet-4-5-20250929")
        response_text = await chat.send_message(UserMessage(text=prompt))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI generation failed: {e}")

    # Extract JSON
    raw = response_text.strip()
    m = re.search(r"\{.*\}", raw, re.DOTALL)
    if not m:
        raise HTTPException(status_code=500, detail="AI returned invalid format")
    try:
        parsed = json.loads(m.group(0))
    except Exception:
        raise HTTPException(status_code=500, detail="Could not parse AI JSON")

    # Build days with ids
    new_days = []
    for d in parsed.get("days", []):
        acts = []
        for a in d.get("activities", []):
            acts.append(Activity(
                time=str(a.get("time", "")),
                title=str(a.get("title", "Activity")),
                description=str(a.get("description", "")),
                location=str(a.get("location", "")),
                cost=float(a.get("cost", 0) or 0),
            ).model_dump())
        new_days.append(Day(
            day_number=int(d.get("day_number", len(new_days) + 1)),
            title=str(d.get("title", f"Day {len(new_days) + 1}")),
            activities=acts,
        ).model_dump())

    new_budget = []
    for b in parsed.get("budget_items", []):
        new_budget.append(BudgetItem(
            category=str(b.get("category", "misc")),
            label=str(b.get("label", "Item")),
            amount=float(b.get("amount", 0) or 0),
        ).model_dump())

    total = sum(b["amount"] for b in new_budget)
    await db.trips.update_one(
        {"trip_id": trip_id},
        {"$set": {
            "days": new_days,
            "budget_items": new_budget,
            "budget_total": total or trip.get("budget_total", 0),
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }},
    )
    doc = await db.trips.find_one({"trip_id": trip_id}, {"_id": 0})
    return trip_doc_to_model(doc).model_dump()


@api_router.get("/")
async def root():
    return {"app": "Traveloop API", "status": "ok"}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
