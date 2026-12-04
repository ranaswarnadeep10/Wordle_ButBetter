from typing import Optional, Tuple
from fastapi import Depends, Header, HTTPException, status
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.db.models import User, UserStatistics, UserStreak
from app.core.security import decode_access_token


def get_player_identity(
    authorization: Optional[str] = Header(default=None),
    x_guest_id: Optional[str] = Header(default=None),
    db: Session = Depends(get_db),
) -> Tuple[Optional[User], Optional[str]]:
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()
        user_id = decode_access_token(token)
        if user_id:
            user = db.query(User).filter(User.id == int(user_id)).first()
            if user:
                return user, None

    if x_guest_id and len(x_guest_id.strip()) >= 8:
        return None, x_guest_id.strip()[:64]

    # Fallback anonymous guest id if client didn't attach one
    return None, "anonymous-default-guest"


def get_or_create_stats_and_streak(
    db: Session, user: Optional[User], guest_id: Optional[str]
) -> Tuple[UserStatistics, UserStreak]:
    if user:
        stats = db.query(UserStatistics).filter(UserStatistics.user_id == user.id).first()
        if not stats:
            stats = UserStatistics(user_id=user.id)
            db.add(stats)
        streak = db.query(UserStreak).filter(UserStreak.user_id == user.id).first()
        if not streak:
            streak = UserStreak(user_id=user.id)
            db.add(streak)
    else:
        stats = db.query(UserStatistics).filter(UserStatistics.guest_id == guest_id).first()
        if not stats:
            stats = UserStatistics(guest_id=guest_id)
            db.add(stats)
        streak = db.query(UserStreak).filter(UserStreak.guest_id == guest_id).first()
        if not streak:
            streak = UserStreak(guest_id=guest_id)
            db.add(streak)
    db.flush()
    return stats, streak
