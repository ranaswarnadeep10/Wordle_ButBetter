from typing import List, Dict


def evaluate_guess(guess: str, target: str) -> List[str]:
    """
    Two-pass Wordle evaluation algorithm handling duplicate letters accurately
    for both 5-letter and 6-letter words.
    """
    guess = guess.upper().strip()
    target = target.upper().strip()

    if len(guess) != len(target) or len(target) not in (5, 6):
        raise ValueError("Both guess and target must be 5 or 6 letters long.")

    n = len(target)
    result = ["absent"] * n
    remaining_target_counts: Dict[str, int] = {}

    for i in range(n):
        if guess[i] == target[i]:
            result[i] = "correct"
        else:
            ch = target[i]
            remaining_target_counts[ch] = remaining_target_counts.get(ch, 0) + 1

    for i in range(n):
        if result[i] == "correct":
            continue
        ch = guess[i]
        if remaining_target_counts.get(ch, 0) > 0:
            result[i] = "present"
            remaining_target_counts[ch] -= 1

    return result


def validate_hard_mode(guess: str, previous_guesses: List[dict]) -> tuple[bool, str]:
    guess = guess.upper()
    for prev in previous_guesses:
        prev_word = prev["guess_word"].upper()
        prev_fb = prev["feedback"]
        for idx, (letter, status) in enumerate(zip(prev_word, prev_fb)):
            if status == "correct" and guess[idx] != letter:
                return False, f"Hard Mode: Position {idx + 1} must be {letter}"
            if status == "present" and letter not in guess:
                return False, f"Hard Mode: Guess must contain {letter}"
    return True, ""