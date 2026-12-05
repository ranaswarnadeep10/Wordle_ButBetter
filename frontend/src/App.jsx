import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { RotateCcw, Share2, Check } from 'lucide-react';
import api from './api/client';
import Navbar from './components/Navbar';
import Board from './components/Board';
import Keyboard from './components/Keyboard';
import {
  HelpModal,
  StatsModal,
  SettingsModal,
  AuthModal,
  LeaderboardModal,
  RoundResultModal,
} from './components/Modals';
import { playTone, buildShareText, formatCountdown } from './utils/helpers';

export default function App() {
  const [mode, setMode] = useState(() => localStorage.getItem('wordle_mode') || 'unlimited');
  const [wordLength, setWordLength] = useState(() => Number(localStorage.getItem('wordle_length')) || 5);
  const [game, setGame] = useState(null);
  const [dailyMeta, setDailyMeta] = useState({ challengeNumber: 1, secondsUntilNext: 0 });
  const [currentGuess, setCurrentGuess] = useState('');
  const [toast, setToast] = useState('');
  const [shakeRow, setShakeRow] = useState(false);
  const [revealingRow, setRevealingRow] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  // User & Preferences
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('wordle_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('wordle_dark') === 'true');
  const [soundEnabled, setSoundEnabled] = useState(() => localStorage.getItem('wordle_sound') !== 'false');
  const [difficulty, setDifficulty] = useState(() => localStorage.getItem('wordle_difficulty') || 'normal');

  // Stats, History & Leaderboard
  const [stats, setStats] = useState(null);
  const [history, setHistory] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);

  // Active Modal
  const [activeModal, setActiveModal] = useState(null);

  const showToast = useCallback((msg, duration = 2200) => {
    setToast(msg);
    if (duration > 0) {
      setTimeout(() => setToast((prev) => (prev === msg ? '' : prev)), duration);
    }
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('wordle_dark', String(darkMode));
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem('wordle_sound', String(soundEnabled));
  }, [soundEnabled]);

  useEffect(() => {
    localStorage.setItem('wordle_difficulty', difficulty);
  }, [difficulty]);

  // Countdown timer tick
  useEffect(() => {
    const timer = setInterval(() => {
      setDailyMeta((prev) => ({
        ...prev,
        secondsUntilNext: prev.secondsUntilNext > 0 ? prev.secondsUntilNext - 1 : 0,
      }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const refreshStatsAndHistory = useCallback(async () => {
    try {
      const [statsRes, histRes] = await Promise.all([
        api.get('/statistics'),
        api.get('/history'),
      ]);
      setStats(statsRes.data);
      setHistory(histRes.data);
    } catch {
      // Ignore transient network issues
    }
  }, []);

  const loadGameForMode = useCallback(
    async (targetMode, forceNew = false, targetLength = wordLength) => {
      try {
        setCurrentGuess('');
        if (targetMode === 'daily') {
          const res = await api.get('/daily/today', {
            params: { word_length: targetLength },
          });
          setDailyMeta({
            challengeNumber: res.data.challenge_number,
            secondsUntilNext: res.data.seconds_until_next,
          });
          setGame(res.data.game);
        } else {
          const res = await api.get('/game/new', {
            params: { force_new: forceNew, difficulty, word_length: targetLength },
          });
          setGame(res.data);
        }
      } catch {
        showToast('Unable to reach server. Check backend connection.');
      }
    },
    [difficulty, wordLength, showToast]
  );

  useEffect(() => {
    loadGameForMode(mode, false, wordLength);
    refreshStatsAndHistory();
  }, [mode, wordLength, loadGameForMode, refreshStatsAndHistory]);

  const handleSwitchMode = (newMode) => {
    if (newMode === mode) return;
    setMode(newMode);
    localStorage.setItem('wordle_mode', newMode);
  };

  const handleSwitchWordLength = (newLength) => {
    if (newLength === wordLength) return;
    setWordLength(newLength);
    localStorage.setItem('wordle_length', String(newLength));
  };

  // Compute persistent keyboard colors (Green > Yellow > Gray)
  const keyStates = useMemo(() => {
    const map = {};
    if (!game?.guesses) return map;
    const rank = { correct: 3, present: 2, absent: 1 };

    for (const g of game.guesses) {
      g.guess_word.split('').forEach((letter, idx) => {
        const fb = g.feedback[idx];
        const prev = map[letter];
        if (!prev || rank[fb] > rank[prev]) {
          map[letter] = fb;
        }
      });
    }
    return map;
  }, [game]);

  const submitCurrentGuess = useCallback(async () => {
    if (!game || game.status !== 'in_progress' || submitting) return;

    const activeLen = game.word_length || wordLength;
    if (currentGuess.length < activeLen) {
      setShakeRow(true);
      playTone('error', soundEnabled);
      showToast(`Enter ${activeLen} letters`);
      setTimeout(() => setShakeRow(false), 380);
      return;
    }

    setSubmitting(true);
    try {
      const endpoint =
        game.game_mode === 'daily'
          ? `/daily/${dailyMeta.challengeNumber}/guess`
          : `/game/${game.id}/guess`;

      const res = await api.post(
        endpoint,
        { guess: currentGuess },
        game.game_mode === 'daily' ? { params: { word_length: activeLen } } : undefined
      );
      const updated = res.data;
      const newRowIdx = updated.guesses.length - 1;

      setRevealingRow(newRowIdx);
      setGame(updated);
      setCurrentGuess('');
      setTimeout(() => setRevealingRow(null), 550);

      if (updated.status === 'won') {
        playTone('win', soundEnabled);
        const praises = ['Genius!', 'Magnificent!', 'Impressive!', 'Splendid!', 'Great!', 'Phew!'];
        showToast(praises[updated.attempts_used - 1] || 'You won!', 3500);
        await refreshStatsAndHistory();
        setTimeout(() => setActiveModal('result'), 650);
      } else if (updated.status === 'lost') {
        playTone('error', soundEnabled);
        showToast(`Answer: ${updated.target_word}`, 5000);
        await refreshStatsAndHistory();
        setTimeout(() => setActiveModal('result'), 650);
      }
    } catch (err) {
      setShakeRow(true);
      playTone('error', soundEnabled);
      showToast(err?.response?.data?.detail || 'Invalid guess');
      setTimeout(() => setShakeRow(false), 380);
    } finally {
      setSubmitting(false);
    }
  }, [game, submitting, currentGuess, wordLength, soundEnabled, showToast, dailyMeta.challengeNumber, refreshStatsAndHistory]);

  const handleKeyInput = useCallback(
    (key) => {
      if (!game || game.status !== 'in_progress' || activeModal) return;

      const activeLen = game.word_length || wordLength;
      if (key === 'ENTER') {
        submitCurrentGuess();
        return;
      }
      if (key === 'BACKSPACE') {
        setCurrentGuess((prev) => prev.slice(0, -1));
        playTone('key', soundEnabled);
        return;
      }
      if (/^[A-Z]$/.test(key) && currentGuess.length < activeLen) {
        setCurrentGuess((prev) => prev + key);
        playTone('key', soundEnabled);
      }
    },
    [game, activeModal, wordLength, submitCurrentGuess, currentGuess.length, soundEnabled]
  );

  // Physical Keyboard Listener
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || activeModal) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        handleKeyInput('ENTER');
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleKeyInput('BACKSPACE');
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        handleKeyInput(e.key.toUpperCase());
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleKeyInput, activeModal]);

  const handleLogin = async (creds) => {
    const res = await api.post('/auth/login', creds);
    localStorage.setItem('wordle_token', res.data.access_token);
    localStorage.setItem('wordle_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    await loadGameForMode(mode, false, wordLength);
    await refreshStatsAndHistory();
  };

  const handleRegister = async (payload) => {
    const res = await api.post('/auth/register', payload);
    localStorage.setItem('wordle_token', res.data.access_token);
    localStorage.setItem('wordle_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    await loadGameForMode(mode, false, wordLength);
    await refreshStatsAndHistory();
  };

  const handleLogout = () => {
    localStorage.removeItem('wordle_token');
    localStorage.removeItem('wordle_user');
    localStorage.removeItem('wordle_guest_id');
    setUser(null);
    setGame(null);
    setStats(null);
    setHistory([]);
    loadGameForMode(mode, false, wordLength);
    refreshStatsAndHistory();
  };

  const openLeaderboard = async () => {
    try {
      const res = await api.get('/leaderboard');
      setLeaderboard(res.data);
    } catch {
      setLeaderboard([]);
    }
    setActiveModal('leaderboard');
  };

  const handleQuickShare = async () => {
    if (!game) return;
    const text = buildShareText({
      gameMode: game.game_mode,
      challengeNumber: dailyMeta.challengeNumber,
      guesses: game.guesses,
      won: game.won,
      dailyStreak: stats?.daily?.current_streak || 0,
    });
    await navigator.clipboard.writeText(text);
    setCopiedShare(true);
    showToast('Result copied to clipboard!');
    setTimeout(() => setCopiedShare(false), 2500);
  };

  return (
    <div className="min-h-screen flex flex-col justify-between">
      <Navbar
        mode={mode}
        onSwitchMode={handleSwitchMode}
        wordLength={wordLength}
        onSwitchWordLength={handleSwitchWordLength}
        onOpenStats={() => {
          refreshStatsAndHistory();
          setActiveModal('stats');
        }}
        onOpenHelp={() => setActiveModal('help')}
        onOpenSettings={() => setActiveModal('settings')}
        onOpenAuth={() => setActiveModal('auth')}
        onOpenLeaderboard={openLeaderboard}
        user={user}
        dailyStreak={stats?.daily?.current_streak || 0}
      />

      {/* Sub-header Mode Status & Toast */}
      <main className="flex-1 flex flex-col items-center justify-between py-2 px-2 max-w-2xl mx-auto w-full">
        <div className="h-8 flex items-center justify-center relative w-full">
          {toast ? (
            <div className="bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs sm:text-sm font-bold px-4 py-1.5 rounded-md shadow-lg z-20">
              {toast}
            </div>
          ) : (
            <div className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 flex items-center gap-2">
              {mode === 'daily' ? (
                <span>
                  {wordLength}-Letter Daily #{String(dailyMeta.challengeNumber).padStart(3, '0')} · Next in{' '}
                  <strong className="font-mono">{formatCountdown(dailyMeta.secondsUntilNext)}</strong>
                </span>
              ) : (
                <span>
                  {wordLength}-Letter Unlimited · Difficulty: <strong className="uppercase">{difficulty}</strong>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Dynamic 5x6 or 6x6 Game Board */}
        <Board
          guesses={game?.guesses || []}
          currentGuess={currentGuess}
          shakeRow={shakeRow}
          revealingRow={revealingRow}
          wordLength={game?.word_length || wordLength}
        />

        {/* Post-Round Action Bar */}
        {game && game.status !== 'in_progress' && (
          <div className="flex items-center gap-3 my-1.5">
            {mode === 'unlimited' && (
              <button
                onClick={() => loadGameForMode('unlimited', true, wordLength)}
                className="flex items-center gap-1.5 bg-[#6aaa64] hover:bg-[#599653] text-white font-bold px-4 py-2 rounded-lg text-sm shadow transition"
              >
                <RotateCcw className="w-4 h-4" />
                <span>New Game</span>
              </button>
            )}
            <button
              onClick={handleQuickShare}
              className="flex items-center gap-1.5 bg-neutral-800 dark:bg-neutral-200 text-white dark:text-neutral-900 font-bold px-4 py-2 rounded-lg text-sm shadow transition"
            >
              {copiedShare ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
              <span>{copiedShare ? 'Copied' : 'Share Result'}</span>
            </button>
          </div>
        )}

        {/* QWERTY Virtual Keyboard */}
        <Keyboard
          keyStates={keyStates}
          onKeyPress={handleKeyInput}
          disabled={!game || game.status !== 'in_progress' || submitting}
        />
      </main>

      {/* Minimalist Footer */}
      <footer className="border-t border-neutral-200 dark:border-neutral-800 py-2 px-4 text-[11px] text-neutral-500 flex flex-wrap items-center justify-center gap-4">
        <button onClick={() => setActiveModal('help')} className="hover:underline">About</button>
        <span>·</span>
        <span>Privacy Policy</span>
        <span>·</span>
        <span>Terms</span>
        <span>·</span>
        <span>v1.1.0</span>
      </footer>

      {/* Modals */}
      {activeModal === 'help' && <HelpModal onClose={() => setActiveModal(null)} />}
      {activeModal === 'stats' && (
        <StatsModal
          onClose={() => setActiveModal(null)}
          stats={stats}
          history={history}
          activeMode={mode}
          currentGame={game}
          dailyChallengeNumber={dailyMeta.challengeNumber}
          secondsUntilNext={dailyMeta.secondsUntilNext}
        />
      )}
      {activeModal === 'settings' && (
        <SettingsModal
          onClose={() => setActiveModal(null)}
          darkMode={darkMode}
          setDarkMode={setDarkMode}
          soundEnabled={soundEnabled}
          setSoundEnabled={setSoundEnabled}
          difficulty={difficulty}
          setDifficulty={setDifficulty}
        />
      )}
      {activeModal === 'auth' && (
        <AuthModal
          onClose={() => setActiveModal(null)}
          user={user}
          onLogin={handleLogin}
          onRegister={handleRegister}
          onLogout={handleLogout}
        />
      )}
      {activeModal === 'leaderboard' && (
        <LeaderboardModal onClose={() => setActiveModal(null)} entries={leaderboard} />
      )}
      {activeModal === 'result' && (
        <RoundResultModal
          onClose={() => setActiveModal(null)}
          game={game}
          dailyChallengeNumber={dailyMeta.challengeNumber}
          dailyStreak={stats?.daily?.current_streak || 0}
          secondsUntilNext={dailyMeta.secondsUntilNext}
          onNewGame={() => loadGameForMode('unlimited', true, wordLength)}
        />
      )}
    </div>
  );
}