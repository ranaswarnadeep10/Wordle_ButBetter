# WORDLE REST API Documentation

Base URL: `http://localhost:8000/api`

## Authentication & Guest Identification Headers
- **Registered Users**: Include `Authorization: Bearer <access_token>`
- **Guest Users**: Include `X-Guest-Id: <uuid-v4>` (automatically persisted in browser `localStorage` so guest sessions, statistics, and daily streaks survive refreshes).

---

## 1. Authentication Endpoints

### `POST /api/auth/register`
Register a new player account and optionally migrate existing guest stats.
- **Body**:
  ```json
  {
    "username": "wordmaster",
    "email": "player@example.com",
    "password": "StrongPassword123!"
  }
  ```
- **Response (`201 Created`)**:
  ```json
  {
    "access_token": "eyJhbGci...",
    "token_type": "bearer",
    "user": { "id": 1, "username": "wordmaster", "email": "player@example.com" }
  }
  ```

### `POST /api/auth/login`
Authenticate existing user.
- **Body**: `{ "email": "player@example.com", "password": "StrongPassword123!" }`
- **Response (`200 OK`)**: `{ "access_token": "...", "token_type": "bearer", "user": { ... } }`

### `POST /api/auth/reset-password`
Reset password for an account.
- **Body**: `{ "email": "player@example.com", "new_password": "NewPassword123!" }`

---

## 2. Unlimited Mode Endpoints

### `GET /api/game/new`
Starts a fresh Unlimited Mode round (or returns active unfinished unlimited round unless `force_new=true`).
- **Query Params**: `force_new=true|false`, `difficulty=normal|hard`
- **Response**:
  ```json
  {
    "id": 42,
    "game_mode": "unlimited",
    "status": "in_progress",
    "attempts_used": 0,
    "max_attempts": 6,
    "won": false,
    "difficulty": "normal",
    "guesses": [],
    "target_word": null
  }
  ```
  > **Security Note**: `target_word` is strictly `null` until `status` becomes `"won"` or `"lost"`.

### `GET /api/game/{id}`
Retrieve active or completed game state (used for refresh persistence).

### `POST /api/game/{id}/guess`
Submit a 5-letter guess for an active Unlimited game.
- **Body**: `{ "guess": "CRANE" }`
- **Validation**:
  - Must be exactly 5 alphabetic characters.
  - Must exist in the `words` dictionary table.
  - In `hard` difficulty, revealed green/yellow hints must be reused.
  - Rejects guesses if game is already `"won"` or `"lost"`, or `attempts_used >= 6`.
- **Response**: Updated game state including `feedback` array (`["correct", "present", "absent", "absent", "present"]`) for each submitted guess.

---

## 3. Daily Challenge Endpoints

### `GET /api/daily/today`
Fetches today's official Daily Challenge (based on `Asia/Kolkata` calendar date) and the player's current progress on it.
- **Response**:
  ```json
  {
    "challenge_id": 15,
    "challenge_number": 15,
    "challenge_date": "2026-12-04",
    "seconds_until_next": 39120,
    "game": {
      "id": 88,
      "game_mode": "daily",
      "status": "in_progress",
      "attempts_used": 1,
      "won": false,
      "guesses": [
        { "attempt_number": 1, "guess_word": "STARE", "feedback": ["absent", "present", "absent", "correct", "absent"] }
      ],
      "target_word": null
    }
  }
  ```

### `POST /api/daily/{id}/guess`
Submit a guess for today's Daily Challenge (`id` is `challenge_id`). Prevents replay once completed.

---

## 4. Statistics, History & Leaderboard

### `GET /api/statistics`
Returns separated **Unlimited Mode** statistics and **Daily Challenge** statistics, including guess distribution (`1` through `6`).

### `GET /api/history`
Returns the player's recent completed rounds across Unlimited and Daily modes.

### `GET /api/leaderboard`
Returns top registered players ranked by Daily Challenge streak, win rate, and average guesses.
