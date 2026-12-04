import React from 'react';

export default function Board({ guesses, currentGuess, shakeRow, revealingRow }) {
  const rows = Array.from({ length: 6 });

  const getTileClasses = (status, hasLetter) => {
    if (status === 'correct') {
      return 'bg-[#6aaa64] dark:bg-[#538d4e] border-[#6aaa64] dark:border-[#538d4e] text-white';
    }
    if (status === 'present') {
      return 'bg-[#c9b458] dark:bg-[#b59f3b] border-[#c9b458] dark:border-[#b59f3b] text-white';
    }
    if (status === 'absent') {
      return 'bg-[#787c7e] dark:bg-[#3a3a3c] border-[#787c7e] dark:border-[#3a3a3c] text-white';
    }
    if (hasLetter) {
      return 'border-neutral-500 dark:border-neutral-400 text-neutral-900 dark:text-white animate-pop';
    }
    return 'border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-white';
  };

  return (
    <div className="grid grid-rows-6 gap-1.5 p-2 select-none" role="grid" aria-label="Wordle Board">
      {rows.map((_, rowIndex) => {
        const submitted = guesses[rowIndex];
        const isCurrent = rowIndex === guesses.length;
        const letters = submitted
          ? submitted.guess_word.split('')
          : isCurrent
          ? currentGuess.padEnd(5, ' ').split('')
          : [' ', ' ', ' ', ' ', ' '];

        return (
          <div
            key={rowIndex}
            className={`grid grid-cols-5 gap-1.5 ${
              isCurrent && shakeRow ? 'animate-shake' : ''
            }`}
          >
            {letters.map((char, colIndex) => {
              const cleanChar = char === ' ' ? '' : char;
              const status = submitted ? submitted.feedback[colIndex] : null;
              const isFlipping = revealingRow === rowIndex;

              return (
                <div
                  key={colIndex}
                  style={isFlipping ? { animationDelay: `${colIndex * 90}ms` } : undefined}
                  className={`w-13 h-13 sm:w-14 sm:h-14 md:w-[60px] md:h-[60px] border-2 flex items-center justify-center text-2xl sm:text-3xl font-extrabold uppercase rounded-sm transition-colors duration-300 ${getTileClasses(
                    status,
                    Boolean(cleanChar)
                  )} ${isFlipping ? 'animate-flip' : ''}`}
                >
                  {cleanChar}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
