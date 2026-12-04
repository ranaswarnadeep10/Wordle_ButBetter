from fastapi import APIRouter, Depends, Header, HTTPException, status
from sqlalchemy.orm import Session
from typing import Optional
from app.db.session import get_db
from app.db.models import User, UserStatistics, UserStreak, Game
from app.schemas.wordle import UserCreate, UserLogin, PasswordResetRequest, TokenResponse, UserOut
from app.core.security import get_password_hash, verify_password, create_access_token

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(
    payload: UserCreate,
    db: Session = Depends(get_db),
):
    if db.query(User).filter(User.email == payload.email.lower()).first():
        raise HTTPException(status_code=400, detail="Email is already registered.")
    if db.query(User).filter(User.username == payload.username).first():
        raise HTTPException(status_code=400, detail="Username is already taken.")

    user = User(
        username=payload.username.strip(),
        email=payload.email.lower().strip(),
        password_hash=get_password_hash(payload.password),
    )
    db.add(user)
    db.flush()

    # Always initialize clean 0-value statistics and streaks for a newly registered account
    stats = UserStatistics(
        user_id=user.id,
        total_games=0,
        total_wins=0,
        win_percentage=0,
        current_streak=0,
        longest_streak=0,
        guess_distribution={"1": 0, "2": 0, "3": 0, "4": 0, "5": 0, "6": 0},
        daily_total_games=0,
        daily_total_wins=0,
        daily_current_streak=0,
        daily_longest_streak=0,
        daily_guess_distribution={"1": 0, "2": 0, "3": 0, "4": 0, "5": 0, "6": 0},
    )
    streak = UserStreak(
        user_id=user.id,
        unlimited_current_streak=0,
        unlimited_longest_streak=0,
        daily_current_streak=0,
        daily_longest_streak=0,
    )
    db.add(stats)
    db.add(streak)

    db.commit()
    db.refresh(user)

    token = create_access_token(subject=str(user.id))
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))

@router.post("/login", response_model=TokenResponse)
def login(payload: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower().strip()).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    token = create_access_token(subject=str(user.id))
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))


@router.post("/reset-password")
def reset_password(payload: PasswordResetRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower().strip()).first()
    if not user:
        raise HTTPException(status_code=404, detail="No account found with that email.")
    user.password_hash = get_password_hash(payload.new_password)
    db.commit()
    return {"message": "Password updated successfully."}
