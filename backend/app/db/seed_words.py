import os
from sqlalchemy.orm import Session
from app.db.models import Word

FALLBACK_WORDS = [
    "ADIEU", "APPLE", "BRICK", "CRANE", "FLAME", "FLOCK",
    "JUMPS", "PLANT", "PLUCK", "ROBOT", "STARE", "STOCK", "STUCK",
    "ACTION", "ANIMAL", "BANANA", "BOTTLE", "BRIDGE", "BRIGHT",
    "CASTLE", "CHANGE", "CIRCLE", "CLOUDY", "COFFEE", "CREATE",
    "DANCER", "DESIGN", "DRAGON", "ENERGY", "FLIGHT", "FLOWER",
    "FOREST", "FRIEND", "FUTURE", "GARDEN", "GOLDEN", "GUITAR",
    "ISLAND", "JUNGLE", "KNIGHT", "LAUNCH", "MARKET", "MASTER",
    "MEMORY", "MIRROR", "MODERN", "MONKEY", "NATURE", "ORANGE",
    "PALACE", "PLANET", "PLAYER", "POCKET", "PUZZLE", "ROCKET",
    "SCHOOL", "SCREEN", "SECRET", "SHADOW", "SILVER", "SIMPLE",
    "SPRING", "SQUARE", "STREAM", "STRONG", "SUMMER", "SYSTEM",
    "TARGET", "TEMPLE", "THRONE", "TRAVEL", "WINTER", "WONDER",
]


def seed_dictionary(db: Session) -> None:
    """
    Loads 5-letter and 6-letter English words from words.txt and words6.txt
    inside backend/app/db/ into the database on startup.
    """
    base_dir = os.path.dirname(__file__)
    word_files = [
        os.path.join(base_dir, "words.txt"),
        os.path.join(base_dir, "words6.txt"),
    ]

    existing_words = {w.word for w in db.query(Word.word).all()}
    new_records = []

    raw_words = list(FALLBACK_WORDS)
    for filepath in word_files:
        if os.path.exists(filepath):
            with open(filepath, "r", encoding="utf-8") as f:
                for line in f:
                    for token in line.replace(",", " ").split():
                        raw_words.append(token.strip().upper())

    for w in raw_words:
        if len(w) in (5, 6) and w.isalpha() and w not in existing_words:
            is_answer = (not w.endswith("S")) or w.endswith("SS")
            new_records.append(Word(word=w, word_length=len(w), is_answer=is_answer))
            existing_words.add(w)

    if new_records:
        db.bulk_save_objects(new_records)
        db.commit()
        print(f"Seeded {len(new_records)} new 5- & 6-letter words (Total: {len(existing_words)}).")