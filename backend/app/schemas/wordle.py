from datetime import datetime, date
from typing import List, Optional, Dict
from pydantic import BaseModel, EmailStr, Field


class UserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=30)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class PasswordResetRequest(BaseModel):
    email: EmailStr
    new_password: str = Field(..., min_length=6, max_length=128)


class UserOut(BaseModel):
    id: int
    username: str
    email: str

    class Config:
        from_attributes = True


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class GuessSubmit(BaseModel):
    guess: str = Field(..., min_length=5, max_length=6)


class GuessOut(BaseModel):
    attempt_number: int
    guess_word: str
    feedback: List[str]


class GameStateOut(BaseModel):
    id: int
    game_mode: str
    word_length: int = 5
    difficulty: str
    status: str
    attempts_used: int
    max_attempts: int = 6
    won: bool
    guesses: List[GuessOut]
    target_word: Optional[str] = None
    started_at: datetime
    completed_at: Optional[datetime] = None


class DailyChallengeOut(BaseModel):
    challenge_id: int
    challenge_number: int
    challenge_date: date
    word_length: int = 5
    seconds_until_next: int
    game: GameStateOut


class ModeStatsOut(BaseModel):
    games_played: int
    games_won: int
    win_percentage: float
    current_streak: int
    longest_streak: int
    average_guesses: float
    guess_distribution: Dict[str, int]


class StatisticsOut(BaseModel):
    unlimited: ModeStatsOut
    daily: ModeStatsOut


class HistoryItemOut(BaseModel):
    id: int
    game_mode: str
    target_word: str
    won: bool
    attempts_used: int
    completed_at: Optional[datetime]


class LeaderboardEntryOut(BaseModel):
    rank: int
    username: str
    daily_current_streak: int
    daily_longest_streak: int
    daily_total_wins: int
    win_percentage: float