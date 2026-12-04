-- WORDLE Initial PostgreSQL Schema

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS words (
    id SERIAL PRIMARY KEY,
    word VARCHAR(5) UNIQUE NOT NULL,
    is_answer BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE INDEX IF NOT EXISTS idx_words_word ON words(word);

CREATE TABLE IF NOT EXISTS games (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    guest_id VARCHAR(64),
    game_mode VARCHAR(20) NOT NULL CHECK (game_mode IN ('unlimited', 'daily')),
    difficulty VARCHAR(20) NOT NULL DEFAULT 'normal',
    target_word_id INTEGER NOT NULL REFERENCES words(id),
    daily_challenge_id INTEGER,
    status VARCHAR(20) NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'won', 'lost')),
    attempts_used INTEGER NOT NULL DEFAULT 0,
    won BOOLEAN NOT NULL DEFAULT FALSE,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_games_user_id ON games(user_id);
CREATE INDEX IF NOT EXISTS idx_games_guest_id ON games(guest_id);

CREATE TABLE IF NOT EXISTS guesses (
    id SERIAL PRIMARY KEY,
    game_id INTEGER NOT NULL REFERENCES games(id) ON DELETE CASCADE,
    guess_word VARCHAR(5) NOT NULL,
    feedback JSONB NOT NULL,
    attempt_number INTEGER NOT NULL CHECK (attempt_number BETWEEN 1 AND 6),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(game_id, attempt_number)
);

CREATE TABLE IF NOT EXISTS user_statistics (
    id SERIAL PRIMARY KEY,
    user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    guest_id VARCHAR(64) UNIQUE,
    total_games INTEGER NOT NULL DEFAULT 0,
    total_wins INTEGER NOT NULL DEFAULT 0,
    win_percentage NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    current_streak INTEGER NOT NULL DEFAULT 0,
    longest_streak INTEGER NOT NULL DEFAULT 0,
    guess_distribution JSONB NOT NULL DEFAULT '{"1":0,"2":0,"3":0,"4":0,"5":0,"6":0}'::jsonb,
    daily_total_games INTEGER NOT NULL DEFAULT 0,
    daily_total_wins INTEGER NOT NULL DEFAULT 0,
    daily_current_streak INTEGER NOT NULL DEFAULT 0,
    daily_longest_streak INTEGER NOT NULL DEFAULT 0,
    daily_guess_distribution JSONB NOT NULL DEFAULT '{"1":0,"2":0,"3":0,"4":0,"5":0,"6":0}'::jsonb
);

CREATE TABLE IF NOT EXISTS daily_challenges (
    id SERIAL PRIMARY KEY,
    challenge_date DATE UNIQUE NOT NULL,
    word_id INTEGER NOT NULL REFERENCES words(id)
);

CREATE TABLE IF NOT EXISTS daily_records (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    guest_id VARCHAR(64),
    challenge_id INTEGER NOT NULL REFERENCES daily_challenges(id) ON DELETE CASCADE,
    attempts_used INTEGER NOT NULL,
    won BOOLEAN NOT NULL,
    completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_daily_record_user ON daily_records(user_id, challenge_id) WHERE user_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_daily_record_guest ON daily_records(guest_id, challenge_id) WHERE guest_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS user_streaks (
    id SERIAL PRIMARY KEY,
    user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    guest_id VARCHAR(64) UNIQUE,
    unlimited_current_streak INTEGER NOT NULL DEFAULT 0,
    unlimited_longest_streak INTEGER NOT NULL DEFAULT 0,
    daily_current_streak INTEGER NOT NULL DEFAULT 0,
    daily_longest_streak INTEGER NOT NULL DEFAULT 0,
    last_daily_win_date DATE
);
