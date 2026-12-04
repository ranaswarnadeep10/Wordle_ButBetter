import React from 'react';
import { Delete } from 'lucide-react';

const ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACKSPACE'],
];

export default function Keyboard({ keyStates, onKeyPress, disabled }) {
  const getKeyStyle = (key) => {
    const status = keyStates[key];
    if (status === 'correct') {
      return 'bg-[#6aaa64] dark:bg-[#538d4e] text-white border-transparent';
    }
    if (status === 'present') {
      return 'bg-[#c9b458] dark:bg-[#b59f3b] text-white border-transparent';
    }
    if (status === 'absent') {
      return 'bg-[#787c7e] dark:bg-[#3a3a3c] text-white border-transparent';
    }
    return 'bg-neutral-200 dark:bg-[#818384] text-neutral-900 dark:text-white hover:bg-neutral-300 dark:hover:bg-neutral-600';
  };

  return (
    <div className="w-full max-w-lg mx-auto px-1.5 pb-2 select-none">
      {ROWS.map((row, idx) => (
        <div key={idx} className="flex justify-center gap-1 sm:gap-1.5 mb-1.5">
          {row.map((key) => {
            const isSpecial = key === 'ENTER' || key === 'BACKSPACE';
            return (
              <button
                key={key}
                type="button"
                disabled={disabled}
                onClick={() => onKeyPress(key)}
                className={`${
                  isSpecial ? 'px-2.5 sm:px-4 text-xs' : 'flex-1 max-w-[44px] text-sm sm:text-base'
                } h-12 sm:h-14 rounded font-bold uppercase flex items-center justify-center transition active:scale-95 disabled:opacity-60 ${getKeyStyle(
                  key
                )}`}
              >
                {key === 'BACKSPACE' ? <Delete className="w-5 h-5" /> : key}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
