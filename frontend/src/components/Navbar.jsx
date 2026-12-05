import React from 'react';
import { BarChart2, HelpCircle, Settings, User, Trophy, Flame, Infinity as InfinityIcon } from 'lucide-react';

export default function Navbar({
  mode,
  onSwitchMode,
  wordLength,
  onSwitchWordLength,
  onOpenStats,
  onOpenHelp,
  onOpenSettings,
  onOpenAuth,
  onOpenLeaderboard,
  user,
  dailyStreak,
}) {
  return (
    <header className="w-full border-b border-neutral-200 dark:border-neutral-800 px-3 sm:px-6 py-2.5 flex items-center justify-between max-w-4xl mx-auto">
      {/* Left Navigation: Help, Mode Switcher & 5L/6L Toggle */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <button
          onClick={onOpenHelp}
          title="How to Play"
          className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
          aria-label="How to play"
        >
          <HelpCircle className="w-5 h-5" />
        </button>

        <div className="flex items-center bg-neutral-100 dark:bg-neutral-800/90 p-1 rounded-lg text-xs sm:text-sm font-semibold">
          <button
            onClick={() => onSwitchMode('unlimited')}
            className={`flex items-center gap-1 px-2 py-1 rounded-md transition ${
              mode === 'unlimited'
                ? 'bg-white dark:bg-neutral-900 text-emerald-600 dark:text-emerald-400 shadow-sm'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            <InfinityIcon className="w-3.5 h-3.5" />
            <span className="hidden xs:inline sm:inline">Unlimited</span>
          </button>
          <button
            onClick={() => onSwitchMode('daily')}
            className={`flex items-center gap-1 px-2 py-1 rounded-md transition ${
              mode === 'daily'
                ? 'bg-white dark:bg-neutral-900 text-amber-600 dark:text-amber-400 shadow-sm'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>Daily</span>
            {dailyStreak > 0 && (
              <span className="ml-0.5 text-[11px] bg-amber-500/20 text-amber-700 dark:text-amber-300 px-1.5 rounded-full">
                {dailyStreak}
              </span>
            )}
          </button>
        </div>

        {/* 5-Letter / 6-Letter Selector */}
        <div className="flex items-center bg-neutral-100 dark:bg-neutral-800/90 p-1 rounded-lg text-xs font-extrabold">
          {[5, 6].map((len) => (
            <button
              key={len}
              onClick={() => onSwitchWordLength(len)}
              title={`Play ${len}-Letter Wordle`}
              className={`px-2 py-1 rounded-md transition ${
                wordLength === len
                  ? 'bg-white dark:bg-neutral-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              {len}L
            </button>
          ))}
        </div>
      </div>

      {/* Center Brand */}
      <h1 className="text-xl sm:text-2xl font-extrabold tracking-widest select-none hidden md:block">
        WORDLE
      </h1>

      {/* Right Navigation: Leaderboard, Stats, Settings, Account */}
      <div className="flex items-center gap-1 sm:gap-2">
        <button
          onClick={onOpenLeaderboard}
          title="Daily Leaderboard"
          className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
          aria-label="Leaderboard"
        >
          <Trophy className="w-5 h-5" />
        </button>
        <button
          onClick={onOpenStats}
          title="Statistics"
          className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
          aria-label="Statistics"
        >
          <BarChart2 className="w-5 h-5" />
        </button>
        <button
          onClick={onOpenSettings}
          title="Settings"
          className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
          aria-label="Settings"
        >
          <Settings className="w-5 h-5" />
        </button>
        <button
          onClick={onOpenAuth}
          title={user ? `Signed in as ${user.username}` : 'Login / Register'}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs font-semibold transition"
        >
          <User className="w-4 h-4" />
          <span className="hidden sm:inline">{user ? user.username : 'Sign In'}</span>
        </button>
      </div>
    </header>
  );
}