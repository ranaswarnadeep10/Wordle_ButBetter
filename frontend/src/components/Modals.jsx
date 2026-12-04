import React, { useState } from 'react';
import { X, Share2, Check, Flame, Infinity as InfinityIcon, Trophy, LogOut } from 'lucide-react';
import { formatCountdown, buildShareText } from '../utils/helpers';

export function ModalShell({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#1a1a1b] border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-2xl w-full max-w-md max-h-[88vh] overflow-y-auto p-5 relative">
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-neutral-200 dark:border-neutral-800">
          <h2 className="text-lg font-extrabold tracking-wide uppercase">{title}</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function HelpModal({ onClose }) {
  return (
    <ModalShell title="How To Play" onClose={onClose}>
      <div className="space-y-4 text-sm text-neutral-700 dark:text-neutral-300">
        <p>Guess the <strong>WORDLE</strong> in 6 tries.</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Each guess must be a valid 5-letter English word.</li>
          <li>The color of the tiles will change to show how close your guess was to the word.</li>
        </ul>
        <div className="space-y-3 pt-2 border-t border-neutral-200 dark:border-neutral-800">
          <p className="font-bold">Examples</p>
          <div>
            <div className="flex gap-1 mb-1">
              <span className="w-9 h-9 bg-[#6aaa64] text-white font-bold flex items-center justify-center rounded-xs">W</span>
              <span className="w-9 h-9 border border-neutral-400 font-bold flex items-center justify-center rounded-xs">E</span>
              <span className="w-9 h-9 border border-neutral-400 font-bold flex items-center justify-center rounded-xs">A</span>
              <span className="w-9 h-9 border border-neutral-400 font-bold flex items-center justify-center rounded-xs">R</span>
              <span className="w-9 h-9 border border-neutral-400 font-bold flex items-center justify-center rounded-xs">Y</span>
            </div>
            <p><strong>W</strong> is in the word and in the correct spot.</p>
          </div>
          <div>
            <div className="flex gap-1 mb-1">
              <span className="w-9 h-9 border border-neutral-400 font-bold flex items-center justify-center rounded-xs">P</span>
              <span className="w-9 h-9 bg-[#c9b458] text-white font-bold flex items-center justify-center rounded-xs">I</span>
              <span className="w-9 h-9 border border-neutral-400 font-bold flex items-center justify-center rounded-xs">L</span>
              <span className="w-9 h-9 border border-neutral-400 font-bold flex items-center justify-center rounded-xs">L</span>
              <span className="w-9 h-9 border border-neutral-400 font-bold flex items-center justify-center rounded-xs">S</span>
            </div>
            <p><strong>I</strong> is in the word but in the wrong spot.</p>
          </div>
          <div>
            <div className="flex gap-1 mb-1">
              <span className="w-9 h-9 border border-neutral-400 font-bold flex items-center justify-center rounded-xs">V</span>
              <span className="w-9 h-9 border border-neutral-400 font-bold flex items-center justify-center rounded-xs">A</span>
              <span className="w-9 h-9 border border-neutral-400 font-bold flex items-center justify-center rounded-xs">G</span>
              <span className="w-9 h-9 bg-[#787c7e] text-white font-bold flex items-center justify-center rounded-xs">U</span>
              <span className="w-9 h-9 border border-neutral-400 font-bold flex items-center justify-center rounded-xs">E</span>
            </div>
            <p><strong>U</strong> is not in the word in any spot.</p>
          </div>
        </div>
      </div>
    </ModalShell>
  );
}

export function StatsModal({
  onClose,
  stats,
  history,
  activeMode,
  currentGame,
  dailyChallengeNumber,
  secondsUntilNext,
}) {
  const [tab, setTab] = useState(activeMode || 'unlimited');
  const [copied, setCopied] = useState(false);

  const currentStats = stats?.[tab] || {
    games_played: 0,
    games_won: 0,
    win_percentage: 0,
    current_streak: 0,
    longest_streak: 0,
    average_guesses: 0,
    guess_distribution: { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0, '6': 0 },
  };

  const maxDist = Math.max(1, ...Object.values(currentStats.guess_distribution));

  const handleShare = async () => {
    if (!currentGame || currentGame.status === 'in_progress') return;
    const text = buildShareText({
      gameMode: currentGame.game_mode,
      challengeNumber: dailyChallengeNumber,
      guesses: currentGame.guesses,
      won: currentGame.won,
      dailyStreak: stats?.daily?.current_streak || 0,
    });
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <ModalShell title="Player Statistics" onClose={onClose}>
      {/* Mode Switch Tabs */}
      <div className="grid grid-cols-2 gap-2 bg-neutral-100 dark:bg-neutral-800 p-1 rounded-lg mb-4 text-xs font-bold">
        <button
          onClick={() => setTab('unlimited')}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-md transition ${
            tab === 'unlimited' ? 'bg-white dark:bg-neutral-900 shadow-xs text-emerald-600' : ''
          }`}
        >
          <InfinityIcon className="w-4 h-4" /> Unlimited Mode
        </button>
        <button
          onClick={() => setTab('daily')}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-md transition ${
            tab === 'daily' ? 'bg-white dark:bg-neutral-900 shadow-xs text-amber-600' : ''
          }`}
        >
          <Flame className="w-4 h-4" /> Daily Challenge
        </button>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-4 gap-2 text-center mb-5">
        <div className="p-2 rounded-lg bg-neutral-50 dark:bg-neutral-900">
          <div className="text-2xl font-extrabold">{currentStats.games_played}</div>
          <div className="text-[11px] text-neutral-500">Played</div>
        </div>
        <div className="p-2 rounded-lg bg-neutral-50 dark:bg-neutral-900">
          <div className="text-2xl font-extrabold">{Math.round(currentStats.win_percentage)}%</div>
          <div className="text-[11px] text-neutral-500">Win %</div>
        </div>
        <div className="p-2 rounded-lg bg-neutral-50 dark:bg-neutral-900">
          <div className="text-2xl font-extrabold">{currentStats.current_streak}</div>
          <div className="text-[11px] text-neutral-500">Current Streak</div>
        </div>
        <div className="p-2 rounded-lg bg-neutral-50 dark:bg-neutral-900">
          <div className="text-2xl font-extrabold">{currentStats.longest_streak}</div>
          <div className="text-[11px] text-neutral-500">Max Streak</div>
        </div>
      </div>

      <div className="text-xs text-neutral-500 mb-4 flex justify-between">
        <span>Games Won: <strong>{currentStats.games_won}</strong></span>
        <span>Avg Guesses: <strong>{currentStats.average_guesses}</strong></span>
      </div>

      {/* Guess Distribution */}
      <h3 className="text-xs font-extrabold uppercase tracking-wider mb-2">Guess Distribution</h3>
      <div className="space-y-1.5 mb-5">
        {[1, 2, 3, 4, 5, 6].map((num) => {
          const count = currentStats.guess_distribution[String(num)] || 0;
          const pct = Math.max(8, Math.round((count / maxDist) * 100));
          return (
            <div key={num} className="flex items-center gap-2 text-xs font-bold">
              <span className="w-3">{num}</span>
              <div className="flex-1 bg-neutral-100 dark:bg-neutral-800 rounded-xs overflow-hidden">
                <div
                  style={{ width: `${pct}%` }}
                  className="bg-[#6aaa64] text-white text-right px-2 py-0.5 transition-all duration-500"
                >
                  {count}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Countdown & Share Button */}
      <div className="flex items-center justify-between gap-3 pt-3 border-t border-neutral-200 dark:border-neutral-800">
        <div>
          <div className="text-[11px] uppercase text-neutral-500 font-bold">Next Daily Word</div>
          <div className="text-lg font-mono font-extrabold">{formatCountdown(secondsUntilNext)}</div>
        </div>
        {currentGame && currentGame.status !== 'in_progress' && (
          <button
            onClick={handleShare}
            className="flex items-center gap-2 bg-[#6aaa64] hover:bg-[#5b9855] text-white font-bold px-4 py-2.5 rounded-lg transition text-sm"
          >
            {copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
            <span>{copied ? 'Copied!' : 'Share Result'}</span>
          </button>
        )}
      </div>

      {/* Recent History */}
      {history && history.length > 0 && (
        <div className="mt-5 pt-4 border-t border-neutral-200 dark:border-neutral-800">
          <h3 className="text-xs font-extrabold uppercase tracking-wider mb-2">Recent Games</h3>
          <div className="space-y-1.5 max-h-36 overflow-y-auto text-xs">
            {history.slice(0, 10).map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between px-2.5 py-1.5 rounded bg-neutral-50 dark:bg-neutral-900"
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold">{item.target_word}</span>
                  <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-neutral-200 dark:bg-neutral-800">
                    {item.game_mode}
                  </span>
                </div>
                <span className={item.won ? 'text-emerald-600 font-bold' : 'text-rose-500 font-bold'}>
                  {item.won ? `${item.attempts_used}/6` : 'X/6'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </ModalShell>
  );
}

export function SettingsModal({
  onClose,
  darkMode,
  setDarkMode,
  soundEnabled,
  setSoundEnabled,
  difficulty,
  setDifficulty,
}) {
  return (
    <ModalShell title="Settings" onClose={onClose}>
      <div className="space-y-4 text-sm">
        <div className="flex items-center justify-between py-2 border-b border-neutral-200 dark:border-neutral-800">
          <div>
            <div className="font-bold">Dark Theme</div>
            <div className="text-xs text-neutral-500">Switch between light and dark appearance</div>
          </div>
          <input
            type="checkbox"
            checked={darkMode}
            onChange={(e) => setDarkMode(e.target.checked)}
            className="w-5 h-5 accent-emerald-600"
          />
        </div>

        <div className="flex items-center justify-between py-2 border-b border-neutral-200 dark:border-neutral-800">
          <div>
            <div className="font-bold">Sound Effects</div>
            <div className="text-xs text-neutral-500">Subtle audio feedback on keystrokes & wins</div>
          </div>
          <input
            type="checkbox"
            checked={soundEnabled}
            onChange={(e) => setSoundEnabled(e.target.checked)}
            className="w-5 h-5 accent-emerald-600"
          />
        </div>

        <div className="flex items-center justify-between py-2">
          <div>
            <div className="font-bold">Difficulty Mode</div>
            <div className="text-xs text-neutral-500">Hard mode requires reusing revealed hints</div>
          </div>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-transparent font-semibold"
          >
            <option value="normal">Normal</option>
            <option value="hard">Hard</option>
          </select>
        </div>
      </div>
    </ModalShell>
  );
}

export function AuthModal({ onClose, user, onLogin, onRegister, onLogout }) {
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isRegister) {
        await onRegister({ username, email, password });
      } else {
        await onLogin({ email, password });
      }
      onClose();
    } catch (err) {
      setError(err?.response?.data?.detail || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  if (user) {
    return (
      <ModalShell title="Player Profile" onClose={onClose}>
        <div className="space-y-4 text-sm">
          <div className="p-4 rounded-lg bg-neutral-100 dark:bg-neutral-900">
            <div className="font-bold text-base">{user.username}</div>
            <div className="text-neutral-500">{user.email}</div>
          </div>
          <p className="text-xs text-neutral-500">
            Your Unlimited Mode & Daily Challenge statistics are synchronized across devices.
          </p>
          <button
            onClick={() => {
              onLogout();
              onClose();
            }}
            className="w-full flex items-center justify-center gap-2 bg-rose-600 hover:bg-rose-700 text-white font-bold py-2.5 rounded-lg transition"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </ModalShell>
    );
  }

  return (
    <ModalShell title={isRegister ? 'Create Account' : 'Sign In'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3 text-sm">
        {error && (
          <div className="p-2.5 rounded bg-rose-500/10 border border-rose-500/30 text-rose-600 text-xs font-semibold">
            {error}
          </div>
        )}
        {isRegister && (
          <div>
            <label className="block text-xs font-bold mb-1">Username</label>
            <input
              type="text"
              required
              minLength={3}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-transparent"
              placeholder="wordmaster"
            />
          </div>
        )}
        <div>
          <label className="block text-xs font-bold mb-1">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-transparent"
            placeholder="player@example.com"
          />
        </div>
        <div>
          <label className="block text-xs font-bold mb-1">Password</label>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-transparent"
            placeholder="••••••••"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[#6aaa64] hover:bg-[#5a9654] text-white font-bold py-2.5 rounded-lg transition"
        >
          {loading ? 'Please wait...' : isRegister ? 'Register & Sync Stats' : 'Sign In'}
        </button>
        <div className="text-center pt-2">
          <button
            type="button"
            onClick={() => setIsRegister(!isRegister)}
            className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold hover:underline"
          >
            {isRegister ? 'Already have an account? Sign In' : 'Need an account? Register'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function LeaderboardModal({ onClose, entries }) {
  return (
    <ModalShell title="Daily Challenge Leaderboard" onClose={onClose}>
      {entries.length === 0 ? (
        <p className="text-sm text-neutral-500 text-center py-6">
          No ranked players yet. Register an account and complete today&apos;s Daily Challenge!
        </p>
      ) : (
        <div className="space-y-2 text-xs">
          {entries.map((row) => (
            <div
              key={row.rank}
              className="flex items-center justify-between p-2.5 rounded-lg bg-neutral-50 dark:bg-neutral-900"
            >
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 font-extrabold flex items-center justify-center">
                  {row.rank}
                </span>
                <div>
                  <div className="font-bold text-sm">{row.username}</div>
                  <div className="text-neutral-500">
                    Max Streak: {row.daily_longest_streak} · Win Rate: {row.win_percentage}%
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1 font-extrabold text-amber-600 dark:text-amber-400 text-sm">
                <Flame className="w-4 h-4" />
                <span>{row.daily_current_streak}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </ModalShell>
  );
}

export function RoundResultModal({
  onClose,
  game,
  dailyChallengeNumber,
  dailyStreak,
  secondsUntilNext,
  onNewGame,
}) {
  const [copied, setCopied] = useState(false);

  if (!game || game.status === 'in_progress') return null;

  const isWin = game.status === 'won';
  const praises = ['Genius!', 'Magnificent!', 'Impressive!', 'Splendid!', 'Great!', 'Phew!'];
  const headline = isWin
    ? praises[game.attempts_used - 1] || 'You Won!'
    : 'Out of Guesses!';

  const handleShare = async () => {
    const text = buildShareText({
      gameMode: game.game_mode,
      challengeNumber: dailyChallengeNumber,
      guesses: game.guesses,
      won: game.won,
      dailyStreak,
    });
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <ModalShell title={headline} onClose={onClose}>
      <div className="text-center space-y-4">
        <p className="text-xs uppercase tracking-wider text-neutral-500 font-bold">
          {isWin
            ? `Solved in ${game.attempts_used} of 6 attempts`
            : 'The correct word was'}
        </p>

        {/* Highlighted Correct Word */}
        <div className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
          {(game.target_word || '').split('').map((letter, idx) => (
            <span
              key={idx}
              className="w-9 h-9 rounded bg-[#6aaa64] dark:bg-[#538d4e] text-white font-extrabold text-lg flex items-center justify-center shadow-xs"
            >
              {letter}
            </span>
          ))}
        </div>

        {/* Mini Emoji Grid Preview */}
        <div className="py-2 flex flex-col items-center gap-1 text-base leading-none select-none">
          {game.guesses.map((g, rIdx) => (
            <div key={rIdx} className="flex gap-1">
              {g.feedback.map((status, cIdx) => (
                <span key={cIdx}>
                  {status === 'correct' ? '🟩' : status === 'present' ? '🟨' : '⬛'}
                </span>
              ))}
            </div>
          ))}
        </div>

        {game.game_mode === 'daily' && (
          <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs flex items-center justify-between">
            <span className="font-bold text-amber-700 dark:text-amber-300">
              🔥 Daily Streak: {dailyStreak ?? 0}
            </span>
            <span className="font-mono font-bold text-neutral-600 dark:text-neutral-300">
              Next: {formatCountdown(secondsUntilNext)}
            </span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-center gap-2.5 pt-2">
          <button
            onClick={handleShare}
            className="flex-1 flex items-center justify-center gap-2 bg-[#6aaa64] hover:bg-[#5a9654] text-white font-bold py-2.5 px-4 rounded-lg transition text-sm shadow"
          >
            {copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
            <span>{copied ? 'Copied!' : 'Share Result'}</span>
          </button>

          {game.game_mode === 'unlimited' && (
            <button
              onClick={() => {
                onClose();
                onNewGame();
              }}
              className="flex-1 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-bold py-2.5 px-4 rounded-lg transition text-sm shadow hover:opacity-90"
            >
              New Game
            </button>
          )}
        </div>
      </div>
    </ModalShell>
  );
}