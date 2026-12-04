import os
from sqlalchemy.orm import Session
from app.db.models import Word

# Fallback list used only if words.txt is missing or empty
FALLBACK_WORDS = [
    "ADIEU", "APPLE", "BRICK", "CRANE", "FLAME", "FLOCK",
    "JUMPS", "PLANT", "PLUCK", "ROBOT", "STARE", "STOCK", "STUCK"
]


def seed_dictionary(db: Session) -> None:
    """
    Loads 5-letter English words from backend/app/db/words.txt into the database.
    Any word not already in the database is inserted automatically on startup.
    """
    words_file = os.path.join(os.path.dirname(__file__), "words.txt")
    existing_words = {w.word for w in db.query(Word.word).all()}
    new_records = []

    raw_words = []
    if os.path.exists(words_file):
        with open(words_file, "r", encoding="utf-8") as f:
            for line in f:
                # Handles one word per line or whitespace/comma-separated words
                for token in line.replace(",", " ").split():
                    raw_words.append(token.strip().upper())

    if not raw_words:
        raw_words = FALLBACK_WORDS

    for w in raw_words:
        if len(w) == 5 and w.isalpha() and w not in existing_words:
            # Keep words ending in 'S' as valid guesses while avoiding plural-only daily answers,
            # except common non-plural -S words like GLASS, GRASS, CHESS, PRESS, etc.
            is_answer = (not w.endswith("S")) or w.endswith("SS")
            new_records.append(Word(word=w, is_answer=is_answer))
            existing_words.add(w)

    if new_records:
        db.bulk_save_objects(new_records)
        db.commit()
        print(f"Seeded {len(new_records)} new words from words.txt (Total: {len(existing_words)}).")