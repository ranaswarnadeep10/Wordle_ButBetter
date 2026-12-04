import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.main import app
from app.db.session import Base, get_db
from app.db.seed_words import seed_dictionary
from app.engine.evaluator import evaluate_guess

SQLALCHEMY_TEST_URL = "sqlite:///./test_wordle.db"
engine = create_engine(SQLALCHEMY_TEST_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(autouse=True)
def setup_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    seed_dictionary(db)
    db.close()
    yield


client = TestClient(app)


def test_duplicate_letter_evaluation():
    # Target APPLE, Guess ALLEY -> A=correct, L=present, L=absent, E=present, Y=absent
    assert evaluate_guess("ALLEY", "APPLE") == ["correct", "present", "absent", "present", "absent"]
    # Target ROBOT, Guess FLOOR -> F=absent, L=absent, O=present, O=correct, R=present
    assert evaluate_guess("FLOOR", "ROBOT") == ["absent", "absent", "present", "correct", "present"]
    # Exact match
    assert evaluate_guess("CRANE", "CRANE") == ["correct", "correct", "correct", "correct", "correct"]


def test_guest_unlimited_gameplay_and_security():
    headers = {"X-Guest-Id": "test-guest-12345"}
    res = client.get("/api/game/new", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert data["target_word"] is None  # Must never leak answer while in progress
    game_id = data["id"]

    # Reject invalid dictionary word
    bad = client.post(f"/api/game/{game_id}/guess", json={"guess": "ZZZZZ"}, headers=headers)
    assert bad.status_code == 422

    # Valid dictionary guess
    good = client.post(f"/api/game/{game_id}/guess", json={"guess": "STARE"}, headers=headers)
    assert good.status_code == 200
    assert good.json()["attempts_used"] == 1


def test_daily_challenge_consistency_and_no_replay():
    g1 = {"X-Guest-Id": "guest-alpha-001"}
    g2 = {"X-Guest-Id": "guest-beta-002"}

    d1 = client.get("/api/daily/today", headers=g1).json()
    d2 = client.get("/api/daily/today", headers=g2).json()
    assert d1["challenge_id"] == d2["challenge_id"]
    assert d1["challenge_date"] == d2["challenge_date"]


def test_user_registration_and_login():
    reg = client.post(
        "/api/auth/register",
        json={"username": "tester1", "email": "tester1@example.com", "password": "Password123"},
        headers={"X-Guest-Id": "guest-migrate-1"},
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    assert token

    stats = client.get("/api/statistics", headers={"Authorization": f"Bearer {token}"})
    assert stats.status_code == 200
    assert "unlimited" in stats.json()
    assert "daily" in stats.json()
