from fastapi import APIRouter, Depends
from sqlmodel import Session
from ..deps import get_current_user
from ..db import get_session
from ..crud import dashboard_stats, get_activity_feed
from ..schemas import DashboardStats

router = APIRouter(prefix='/dashboard', tags=['dashboard'])

@router.get('', response_model=DashboardStats)
def get_dashboard(current_user=Depends(get_current_user), session: Session = Depends(get_session)):
    stats = dashboard_stats(session, current_user.id)
    activities = get_activity_feed(session, current_user.id, limit=10)
    return DashboardStats(**stats, recent_activity=activities)
