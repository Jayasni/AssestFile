from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import TicketCategory


router = APIRouter(prefix="/api/v1/categories", tags=["categories"])


@router.get("")
def list_active_categories(db: Session = Depends(get_db)):
    return db.scalars(
        select(TicketCategory)
        .where(TicketCategory.is_active.is_(True))
        .order_by(TicketCategory.name.asc())
    ).all()
