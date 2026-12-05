from datetime import datetime
from sqlalchemy import (
    Column, Integer, String, Boolean, DateTime, Date, Numeric, ForeignKey, JSON, UniqueConstraint
)
from sqlalchemy.orm import relationship
from app.db.session import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, nullable=False, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow, nullable=False)

    games = relationship("Game", back_populates="user")
    statistics = relationship("UserStatistics", back_populates="user", uselist=False)
    streaks = relationship("UserStreak", back_populates="user", uselist=False)


class Word(Base):
    __tablename__ = "words"

    id = Column(Integer, primary_key=True, index=True)
    word = Column(String(10), unique=True, nullable=False, index=True)
    word_length = Column(Integer, default=5, nullable=False, index=True)
    is_answer = Column(Boolean, default=True, nullable=False)


class DailyChallenge(Base):
    __tablename__ = "daily_challenges"

    id = Column(Integer, primary_key=True, index=True)
    challenge_date = Column(Date, nullable=False, index=True)
    word_length = Column(Integer, default=5, nullable=False, index=True)
    word_id = Column(Integer, ForeignKey("words.id"), nullable=False)

    __table_args__ = (UniqueConstraint("challenge_date", "word_length", name="uq_daily_date_length"),)

    word = relationship("Word")


class Game(Base):
    __tablename__ = "games"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True)
    guest_id = Column(String(64), nullable=True, index=True)
    game_mode = Column(String(20), nullable=False)  # 'unlimited' or 'daily'
    word_length = Column(Integer, default=5, nullable=False)
    difficulty = Column(String(20), default="normal", nullable=False)
    target_word_id = Column(Integer, ForeignKey("words.id"), nullable=False)
    daily_challenge_id = Column(Integer, ForeignKey("daily_challenges.id"), nullable=True)
    status = Column(String(20), default="in_progress", nullable=False)  # 'in_progress', 'won', 'lost'
    attempts_used = Column(Integer, default=0, nullable=False)
    won = Column(Boolean, default=False, nullable=False)
    started_at = Column(DateTime(timezone=True), default=datetime.utcnow, nullable=False)
    completed_at = Column(DateTime(timezone=True), nullable=True)

    user = relationship("User", back_populates="games")
    target_word = relationship("Word")
    guesses = relationship("Guess", back_populates="game", order_by="Guess.attempt_number", cascade="all, delete-orphan")


class Guess(Base):
    __tablename__ = "guesses"

    id = Column(Integer, primary_key=True, index=True)
    game_id = Column(Integer, ForeignKey("games.id", ondelete="CASCADE"), nullable=False, index=True)
    guess_word = Column(String(10), nullable=False)
    feedback = Column(JSON, nullable=False)
    attempt_number = Column(Integer, nullable=False)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow, nullable=False)

    __table_args__ = (UniqueConstraint("game_id", "attempt_number", name="uq_game_attempt"),)

    game = relationship("Game", back_populates="guesses")


class UserStatistics(Base):
    __tablename__ = "user_statistics"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=True)
    guest_id = Column(String(64), unique=True, nullable=True)

    # Unlimited Mode Stats
    total_games = Column(Integer, default=0, nullable=False)
    total_wins = Column(Integer, default=0, nullable=False)
    win_percentage = Column(Numeric(5, 2), default=0.00, nullable=False)
    current_streak = Column(Integer, default=0, nullable=False)
    longest_streak = Column(Integer, default=0, nullable=False)
    guess_distribution = Column(JSON, default=lambda: {"1": 0, "2": 0, "3": 0, "4": 0, "5": 0, "6": 0}, nullable=False)

    # Daily Mode Stats (strictly separated from Unlimited Mode)
    daily_total_games = Column(Integer, default=0, nullable=False)
    daily_total_wins = Column(Integer, default=0, nullable=False)
    daily_current_streak = Column(Integer, default=0, nullable=False)
    daily_longest_streak = Column(Integer, default=0, nullable=False)
    daily_guess_distribution = Column(JSON, default=lambda: {"1": 0, "2": 0, "3": 0, "4": 0, "5": 0, "6": 0}, nullable=False)

    user = relationship("User", back_populates="statistics")


class DailyRecord(Base):
    __tablename__ = "daily_records"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=True)
    guest_id = Column(String(64), nullable=True)
    challenge_id = Column(Integer, ForeignKey("daily_challenges.id", ondelete="CASCADE"), nullable=False)
    attempts_used = Column(Integer, nullable=False)
    won = Column(Boolean, nullable=False)
    completed_at = Column(DateTime(timezone=True), default=datetime.utcnow, nullable=False)

    challenge = relationship("DailyChallenge")


class UserStreak(Base):
    __tablename__ = "user_streaks"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=True)
    guest_id = Column(String(64), unique=True, nullable=True)
    unlimited_current_streak = Column(Integer, default=0, nullable=False)
    unlimited_longest_streak = Column(Integer, default=0, nullable=False)
    daily_current_streak = Column(Integer, default=0, nullable=False)
    daily_longest_streak = Column(Integer, default=0, nullable=False)
    last_daily_win_date = Column(Date, nullable=True)

    user = relationship("User", back_populates="streaks")