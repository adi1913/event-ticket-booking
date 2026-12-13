"""Seed an admin account and sample events.   Run from backend/:  python -m app.seed

Safe to run repeatedly: existing admin / event codes are left untouched.
The admin password is read from ADMIN_PASSWORD in your .env (never hardcoded).

Cover images: set `image_url` on any event (admin UI or below) to a photo URL you have the
right to use. Events without one show the app's built-in typographic cover.
"""
from datetime import timedelta
from decimal import Decimal

from sqlalchemy import select

from app.core.config import get_settings
from app.core.security import hash_password
from app.core.time import utcnow
from app.db.base import Base
from app.db.session import SessionLocal, engine
from app.models.event import Event
from app.models.user import User, UserRole

# (code, name, category, venue, days from now, hour UTC, minute, price INR, seats, description)
SAMPLE_EVENTS = [
    ("MUS-0001", "Monsoon Sessions: Live Indie Night", "concert", "Phoenix Open Arena, Bengaluru", 6, 13, 30, "1499.00", 400,
     "Five independent bands, one open-air stage. Gates open at 5 pm; food trucks on site."),
    ("MUS-0002", "Carnatic & Jazz Crossover", "concert", "Narada Gana Sabha, Chennai", 11, 13, 0, "899.00", 250,
     "A violin, a saxophone and a mridangam in conversation. Seated, acoustic, no amplification."),
    ("MUS-0003", "Sufi Nights at the Fort", "concert", "Golconda Fort Grounds, Hyderabad", 19, 14, 0, "1999.00", 600,
     "An evening of qawwali under the stars, with heritage-walk access from 4 pm."),
    ("CON-0001", "Build India Dev Summit", "conference", "HICC Convention Centre, Hyderabad", 24, 3, 30, "3500.00", 800,
     "Two days of talks on backend engineering, cloud and applied AI. Includes lunch and workshop access."),
    ("CON-0002", "Product Design Forum", "conference", "The Leela Palace, Bengaluru", 38, 3, 30, "4200.00", 300,
     "Designers and PMs on research, systems and shipping. Limited hands-on lab seats."),
    ("SPT-0001", "Premier Kabaddi: Semi-final", "sports", "Gachibowli Indoor Stadium, Hyderabad", 9, 14, 0, "600.00", 1200,
     "The league semi-final. Gates open two hours before the first whistle."),
    ("SPT-0002", "Coastal Half Marathon", "sports", "Marina Beach Road, Chennai", 27, 0, 30, "1100.00", 2000,
     "21 km along the shoreline. Race kit, timing chip and finisher medal included."),
    ("SPT-0003", "Corporate Cricket Cup Finals", "sports", "Chinnaswamy Stadium, Bengaluru", 45, 8, 0, "450.00", 3000,
     "Eight company teams, one trophy. Family enclosure available."),
    ("THR-0001", "The Last Train to Tirupati", "theatre", "Ravindra Bharathi, Hyderabad", 7, 13, 30, "700.00", 350,
     "A new Telugu stage play about a family reunion in one train compartment. Runs 105 minutes."),
    ("THR-0002", "Hamlet, Reimagined", "theatre", "Prithvi Theatre, Mumbai", 15, 13, 30, "950.00", 180,
     "An English-language staging with a modern cast and live percussion."),
    ("COM-0001", "Stand-up Saturday", "comedy", "Habitat Comedy Club, Mumbai", 4, 14, 30, "799.00", 150,
     "Six comics, one late show. 16+; two-drink minimum not enforced, enthusiasm is."),
    ("FES-0001", "Pongal Food & Craft Festival", "festival", "People's Plaza, Hyderabad", 33, 4, 0, "250.00", 2500,
     "Regional kitchens, weaving demonstrations and folk performances across three days."),
]


def seed() -> None:
    settings = get_settings()
    if not settings.admin_password:
        raise SystemExit("Set ADMIN_PASSWORD (and optionally ADMIN_EMAIL) in backend/.env before seeding.")

    if settings.auto_create_tables:
        Base.metadata.create_all(bind=engine)

    now = utcnow()
    with SessionLocal() as db:
        email = settings.admin_email.lower()
        if db.scalar(select(User).where(User.email == email)) is None:
            db.add(User(full_name="Site Admin", email=email,
                        hashed_password=hash_password(settings.admin_password), role=UserRole.ADMIN))
            print(f"Created admin account: {email}")
        else:
            print(f"Admin account already exists: {email}")

        created = 0
        for code, name, category, venue, days, hour, minute, price, seats, description in SAMPLE_EVENTS:
            if db.scalar(select(Event).where(Event.event_code == code)):
                continue
            starts = (now + timedelta(days=days)).replace(hour=hour, minute=minute, second=0, microsecond=0)
            db.add(Event(event_code=code, name=name, description=description, venue=venue, category=category,
                         event_date=starts, ticket_price=Decimal(price), total_seats=seats,
                         available_seats=seats, image_url=None))
            created += 1
        db.commit()
        print(f"Created {created} sample event(s).")


if __name__ == "__main__":
    seed()
