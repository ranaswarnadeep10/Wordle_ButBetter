from datetime import datetime, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy.sql.expression import func

from app.db.session import get_db
from app.db.models import Game, Guess, Word, DailyChallenge, DailyRecord
from app.schemas.wordle import GameStateOut, GuessSubmit, GuessOut, DailyChallengeOut
from app.engine.evaluator import evaluate_guess, validate_hard_mode
from app.routers.deps import get_player_identity, get_or_create_stats_and_streak
from app.core.security import get_current_ist_date, get_seconds_until_next_midnight

router = APIRouter(tags=["Gameplay"])


def serialize_game(game: Game) -> GameStateOut:
    # Security: NEVER expose target_word until the game is won or lost
    revealed_word = game.target_word.word if game.status in ("won", "lost") else None
    return GameStateOut(
        id=game.id,
        game_mode=game.game_mode,
        difficulty=game.difficulty,
        status=game.status,
        attempts_used=game.attempts_used,
        max_attempts=6,
        won=game.won,
        guesses=[
            GuessOut(
                attempt_number=g.attempt_number,
                guess_word=g.guess_word,
                feedback=g.feedback,
            )
            for g in game.guesses
        ],
        target_word=revealed_word,
        started_at=game.started_at,
        completed_at=game.completed_at,
    )


def _apply_guess_to_game(db: Session, game: Game, raw_guess: str, user, guest_id: Optional[str]) -> GameStateOut:
    if game.status != "in_progress":
        raise HTTPException(status_code=400, detail="This game is already completed.")

    if game.attempts_used >= 6:
        raise HTTPException(status_code=400, detail="Maximum 6 attempts reached.")

    guess_word = raw_guess.strip().upper()
    if len(guess_word) != 5 or not guess_word.isalpha():
        raise HTTPException(status_code=400, detail="Guess must be exactly 5 letters.")

    # Validate word against approved dictionary
    valid_word = db.query(Word).filter(Word.word == guess_word).first()
    if not valid_word:
        raise HTTPException(status_code=422, detail="Not in word list.")

    # Enforce Hard Mode constraints if enabled
    if game.difficulty == "hard" and game.guesses:
        prev = [{"guess_word": g.guess_word, "feedback": g.feedback} for g in game.guesses]
        ok, msg = validate_hard_mode(guess_word, prev)
        if not ok:
            raise HTTPException(status_code=422, detail=msg)

    target_word = game.target_word.word.upper()
    feedback = evaluate_guess(guess_word, target_word)

    attempt_num = game.attempts_used + 1
    guess_row = Guess(
        game_id=game.id,
        guess_word=guess_word,
        feedback=feedback,
        attempt_number=attempt_num,
    )
    db.add(guess_row)
    game.attempts_used = attempt_num

    is_win = all(f == "correct" for f in feedback)
    is_loss = (not is_win) and (attempt_num >= 6)

    if is_win or is_loss:
        game.status = "won" if is_win else "lost"
        game.won = is_win
        game.completed_at = datetime.utcnow()

        stats, streak = get_or_create_stats_and_streak(db, user, guest_id)

        if game.game_mode == "unlimited":
            stats.total_games += 1
            if is_win:
                stats.total_wins += 1
                stats.current_streak += 1
                streak.unlimited_current_streak = stats.current_streak
                if stats.current_streak > stats.longest_streak:
                    stats.longest_streak = stats.current_streak
                    streak.unlimited_longest_streak = stats.longest_streak
                dist = dict(stats.guess_distribution or {"1": 0, "2": 0, "3": 0, "4": 0, "5": 0, "6": 0})
                dist[str(attempt_num)] = dist.get(str(attempt_num), 0) + 1
                stats.guess_distribution = dist
            else:
                stats.current_streak = 0
                streak.unlimited_current_streak = 0

            stats.win_percentage = round((stats.total_wins / stats.total_games) * 100, 2)

        elif game.game_mode == "daily":
            # Ensure player cannot record duplicate daily results
            existing_rec_q = db.query(DailyRecord).filter(DailyRecord.challenge_id == game.daily_challenge_id)
            if user:
                existing_rec = existing_rec_q.filter(DailyRecord.user_id == user.id).first()
            else:
                existing_rec = existing_rec_q.filter(DailyRecord.guest_id == guest_id).first()

            if not existing_rec:
                rec = DailyRecord(
                    user_id=user.id if user else None,
                    guest_id=None if user else guest_id,
                    challenge_id=game.daily_challenge_id,
                    attempts_used=attempt_num,
                    won=is_win,
                )
                db.add(rec)

                today = get_current_ist_date()
                yesterday = today - timedelta(days=1)

                stats.daily_total_games += 1
                if is_win:
                    stats.daily_total_wins += 1
                    if streak.last_daily_win_date == yesterday:
                        stats.daily_current_streak += 1
                    elif streak.last_daily_win_date == today:
                        pass
                    else:
                        stats.daily_current_streak = 1

                    streak.last_daily_win_date = today
                    streak.daily_current_streak = stats.daily_current_streak
                    if stats.daily_current_streak > stats.daily_longest_streak:
                        stats.daily_longest_streak = stats.daily_current_streak
                        streak.daily_longest_streak = stats.daily_longest_streak

                    d_dist = dict(stats.daily_guess_distribution or {"1": 0, "2": 0, "3": 0, "4": 0, "5": 0, "6": 0})
                    d_dist[str(attempt_num)] = d_dist.get(str(attempt_num), 0) + 1
                    stats.daily_guess_distribution = d_dist
                else:
                    stats.daily_current_streak = 0
                    streak.daily_current_streak = 0

    db.commit()
    db.refresh(game)
    return serialize_game(game)


@router.get("/game/new", response_model=GameStateOut)
def start_or_resume_unlimited_game(
    force_new: bool = Query(default=False),
    difficulty: str = Query(default="normal"),
    identity=Depends(get_player_identity),
    db: Session = Depends(get_db),
):
    user, guest_id = identity

    # Resume active game on refresh unless user explicitly clicked "New Game"
    if not force_new:
        q = db.query(Game).filter(Game.game_mode == "unlimited", Game.status == "in_progress")
        active_game = q.filter(Game.user_id == user.id).order_by(Game.id.desc()).first() if user else q.filter(Game.guest_id == guest_id).order_by(Game.id.desc()).first()
        if active_game:
            return serialize_game(active_game)

    # Avoid immediate repeat of last played word
    last_q = db.query(Game).filter(Game.game_mode == "unlimited")
    last_game = last_q.filter(Game.user_id == user.id).order_by(Game.id.desc()).first() if user else last_q.filter(Game.guest_id == guest_id).order_by(Game.id.desc()).first()

    word_q = db.query(Word).filter(Word.is_answer.is_(True))
    if last_game:
        word_q = word_q.filter(Word.id != last_game.target_word_id)

    chosen_word = word_q.order_by(func.random()).first() or db.query(Word).first()
    if not chosen_word:
        raise HTTPException(status_code=500, detail="Dictionary is empty.")

    diff = difficulty.lower() if difficulty.lower() in ("easy", "normal", "hard") else "normal"
    new_game = Game(
        user_id=user.id if user else None,
        guest_id=None if user else guest_id,
        game_mode="unlimited",
        difficulty=diff,
        target_word_id=chosen_word.id,
        status="in_progress",
    )
    db.add(new_game)
    db.commit()
    db.refresh(new_game)
    return serialize_game(new_game)


@router.get("/game/{game_id}", response_model=GameStateOut)
def get_game_state(
    game_id: int,
    identity=Depends(get_player_identity),
    db: Session = Depends(get_db),
):
    user, guest_id = identity
    game = db.query(Game).filter(Game.id == game_id).first()
    if not game:
        raise HTTPException(status_code=404, detail="Game not found.")
    if user and game.user_id and game.user_id != user.id:
        raise HTTPException(status_code=403, detail="Access denied.")
    if not user and game.guest_id and game.guest_id != guest_id:
        raise HTTPException(status_code=403, detail="Access denied.")
    return serialize_game(game)


@router.post("/game/{game_id}/guess", response_model=GameStateOut)
def submit_unlimited_guess(
    game_id: int,
    payload: GuessSubmit,
    identity=Depends(get_player_identity),
    db: Session = Depends(get_db),
):
    user, guest_id = identity
    game = db.query(Game).filter(Game.id == game_id).first()
    if not game:
        raise HTTPException(status_code=404, detail="Game not found.")
    if user and game.user_id and game.user_id != user.id:
        raise HTTPException(status_code=403, detail="Not your game session.")
    if not user and game.guest_id and game.guest_id != guest_id:
        raise HTTPException(status_code=403, detail="Not your guest session.")

    return _apply_guess_to_game(db, game, payload.guess, user, guest_id)


def _get_or_create_today_challenge(db: Session) -> DailyChallenge:
    today = get_current_ist_date()
    challenge = db.query(DailyChallenge).filter(DailyChallenge.challenge_date == today).first()
    if challenge:
        return challenge

    # Deterministic selection based on date ordinal so all players get the exact same word
    all_words = db.query(Word).filter(Word.is_answer.is_(True)).order_by(Word.id).all()
    if not all_words:
        raise HTTPException(status_code=500, detail="Dictionary empty.")
    selected = all_words[today.toordinal() % len(all_words)]

    challenge = DailyChallenge(challenge_date=today, word_id=selected.id)
    db.add(challenge)
    db.commit()
    db.refresh(challenge)
    return challenge


@router.get("/daily/today", response_model=DailyChallengeOut)
def get_today_daily_challenge(
    identity=Depends(get_player_identity),
    db: Session = Depends(get_db),
):
    user, guest_id = identity
    challenge = _get_or_create_today_challenge(db)

    q = db.query(Game).filter(Game.game_mode == "daily", Game.daily_challenge_id == challenge.id)
    game = q.filter(Game.user_id == user.id).first() if user else q.filter(Game.guest_id == guest_id).first()

    if not game:
        game = Game(
            user_id=user.id if user else None,
            guest_id=None if user else guest_id,
            game_mode="daily",
            difficulty="normal",
            target_word_id=challenge.word_id,
            daily_challenge_id=challenge.id,
            status="in_progress",
        )
        db.add(game)
        db.commit()
        db.refresh(game)

    return DailyChallengeOut(
        challenge_id=challenge.id,
        challenge_number=challenge.id,
        challenge_date=challenge.challenge_date,
        seconds_until_next=get_seconds_until_next_midnight(),
        game=serialize_game(game),
    )


@router.post("/daily/{challenge_id}/guess", response_model=GameStateOut)
def submit_daily_guess(
    challenge_id: int,
    payload: GuessSubmit,
    identity=Depends(get_player_identity),
    db: Session = Depends(get_db),
):
    user, guest_id = identity
    today_challenge = _get_or_create_today_challenge(db)
    if today_challenge.id != challenge_id:
        raise HTTPException(status_code=400, detail="Daily challenge has expired or is invalid.")

    q = db.query(Game).filter(Game.game_mode == "daily", Game.daily_challenge_id == challenge_id)
    game = q.filter(Game.user_id == user.id).first() if user else q.filter(Game.guest_id == guest_id).first()
    if not game:
        raise HTTPException(status_code=404, detail="Daily game session not initialized.")

    return _apply_guess_to_game(db, game, payload.guess, user, guest_id)
