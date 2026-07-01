import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sqlalchemy import text
from app.database import SessionLocal

db = SessionLocal()
try:
    v = db.execute(text("SELECT version_num FROM alembic_version")).scalar()
    print("alembic:", v)
    cols = db.execute(
        text(
            "SELECT column_name FROM information_schema.columns "
            "WHERE table_name='car_listings' AND column_name IN ('salon_id','home_pinned_until')"
        )
    ).fetchall()
    print("cols:", cols)
    cnt = db.execute(text("SELECT status, count(*) FROM car_listings GROUP BY status")).fetchall()
    print("listings:", cnt)
    featured = db.execute(
        text(
            "SELECT count(*) FROM car_listings WHERE status='published' AND featured_until > now()"
        )
    ).scalar()
    print("featured_active:", featured)
    for t in ("leads", "salons", "favorite_listings"):
        exists = db.execute(text(f"SELECT to_regclass('public.{t}')")).scalar()
        print(f"table {t}:", exists)
except Exception as e:
    print("err:", e)
finally:
    db.close()
