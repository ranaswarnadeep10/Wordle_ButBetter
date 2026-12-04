from datetime import timedelta
from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.db.models import Game, User, UserStatistics
from app.schemas.wordle import StatisticsOut, ModeStatsOut, HistoryItemOut, LeaderboardEntryOut
from app.routers.deps import get_player_identity, get_or_create_stats_and_streak
from app.core.security import get_current_ist_date

router = APIRouter(tags=["Statistics & Leaderboard"])


def _compute_avg_guesses(dist: dict, total_wins: int) -> float:
    if not total_wins:
        return 0.0
    total_attempts = sum(int(k) * int(v) for k, v in (dist or {}).items())
    return round(total_attempts / total_wins, 2)


@router.get("/statistics", response_model=StatisticsOut)
def get_statistics(
    identity=Depends(get_player_identity),
    db: Session = Depends(get_db),
):
    user, guest_id = identity
    stats, streak = get_or_create_stats_and_streak(db, user, guest_id)

    # Check if daily streak broke due to missed calendar day
    today = get_current_ist_date()
    yesterday = today - timedelta(days=1)
    if streak.last_daily_win_date and streak.last_daily_win_date < yesterday:
        stats.daily_current_streak = 0
        streak.daily_current_streak = 0

    db.commit()

    u_dist = stats.guess_distribution or {"1": 0, "2": 0, "3": 0, "4": 0, "5": 0, "6": 0}
    d_dist = stats.daily_guess_distribution or {"1": 0, "2": 0, "3": 0, "4": 0, "5": 0, "6": 0}

    daily_win_pct = round((stats.daily_total_wins / stats.daily_total_games) * 100, 2) if stats.daily_total_games else 0.0

    return StatisticsOut(
        unlimited=ModeStatsOut(
            games_played=stats.total_games,
            games_won=stats.total_wins,
            win_percentage=float(stats.win_percentage),
            current_streak=stats.current_streak,
            longest_streak=stats.longest_streak,
            average_guesses=_compute_avg_guesses(u_dist, stats.total_wins),
            guess_distribution={str(i): int(u_dist.get(str(i), 0)) for i in range(1, 7)},
        ),
        daily=ModeStatsOut(
            games_played=stats.daily_total_games,
            games_won=stats.daily_total_wins,
            win_percentage=daily_win_pct,
            current_streak=stats.daily_current_streak,
            longest_streak=stats.daily_longest_streak,
            average_guesses=_compute_avg_guesses(d_dist, stats.daily_total_wins),
            guess_distribution={str(i): int(d_dist.get(str(i), 0)) for i in range(1, 7)},
        ),
    )


@router.get("/history", response_model=List[HistoryItemOut])
def get_history(
    identity=Depends(get_player_identity),
    db: Session = Depends(get_db),
):
    user, guest_id = identity
    q = db.query(Game).filter(Game.status.in_(["won", "lost"]))
    if user:
        q = q.filter(Game.user_id == user.id)
    else:
        q = q.filter(Game.guest_id == guest_id)

    games = q.order_by(Game.completed_at.desc()).limit(25).all()
    return [
        HistoryItemOut(
            id=g.id,
            game_mode=g.game_mode,
            target_word=g.target_word.word,
            won=g.won,
            attempts_used=g.attempts_used,
            completed_at=g.completed_at,
        )
        for g in games
    ]


@router.get("/leaderboard", response_model=List[LeaderboardEntryOut])
def get_leaderboard(db: Session = Depends(get_db)):
    rows = (
        db.query(UserStatistics, User)
        .join(User, UserStatistics.user_id == User.id)
        .filter(UserStatistics.user_id.isnot(None))
        .order_by(
            UserStatistics.daily_current_streak.desc(),
            UserStatistics.daily_longest_streak.desc(),
            UserStatistics.daily_total_wins.desc(),
            UserStatistics.win_percentage.desc(),
        )
        .limit(20)
        .all()
    )

    result = []
    for idx, (st, usr) in enumerate(rows, start=1):
        d_pct = round((st.daily_total_wins / st.daily_total_games) * 100, 1) if st.daily_total_games else float(st.win_percentage)
        result.append(
            LeaderboardEntryOut(
                rank=idx,
                username=usr.username,
                daily_current_streak=st.daily_current_streak,
                daily_longest_streak=st.daily_longest_streak,
                daily_total_wins=st.daily_total_wins,
                win_percentage=d_pct,
            )
        )
    return result
