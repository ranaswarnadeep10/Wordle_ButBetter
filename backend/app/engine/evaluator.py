from typing import List, Dict


def evaluate_guess(guess: str, target: str) -> List[str]:
    """
    Two-pass Wordle evaluation algorithm handling duplicate letters accurately.
    Returns list of 5 statuses: 'correct' (green), 'present' (yellow), 'absent' (gray).
    """
    guess = guess.upper().strip()
    target = target.upper().strip()

    if len(guess) != 5 or len(target) != 5:
        raise ValueError("Both guess and target must be 5 letters long.")

    result = ["absent"] * 5
    remaining_target_counts: Dict[str, int] = {}

    # First pass: mark exact matches ('correct') and tally unused target letters
    for i in range(5):
        if guess[i] == target[i]:
            result[i] = "correct"
        else:
            ch = target[i]
            remaining_target_counts[ch] = remaining_target_counts.get(ch, 0) + 1

    # Second pass: mark misplaced matches ('present') only if unused target letter count > 0
    for i in range(5):
        if result[i] == "correct":
            continue
        ch = guess[i]
        if remaining_target_counts.get(ch, 0) > 0:
            result[i] = "present"
            remaining_target_counts[ch] -= 1

    return result


def validate_hard_mode(guess: str, previous_guesses: List[dict]) -> tuple[bool, str]:
    """
    In Hard Mode, any revealed hints ('correct' at index i, or 'present' letters)
    must be used in subsequent guesses.
    """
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
