export function formatCountdown(totalSeconds) {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return [hrs, mins, secs].map((v) => String(v).padStart(2, '0')).join(':');
}

export function buildShareText({ gameMode, challengeNumber, guesses, won, dailyStreak }) {
  const header =
    gameMode === 'daily'
      ? `WORDLE\nDaily Challenge #${String(challengeNumber || 1).padStart(3, '0')}`
      : 'WORDLE\nUnlimited Mode';

  const grid = guesses
    .map((g) =>
      g.feedback
        .map((status) => {
          if (status === 'correct') return '🟩';
          if (status === 'present') return '🟨';
          return '⬛';
        })
        .join(' ')
    )
    .join('\n');

  const summary = won ? `Solved in ${guesses.length}/6 guesses!` : 'Failed (X/6)';
  const streakLine = gameMode === 'daily' ? `\n\n🔥 Daily Streak: ${dailyStreak ?? 0}` : '';

  return `${header}\n\n${grid}\n\n${summary}${streakLine}`;
}

export function playTone(type = 'key', enabled = true) {
  if (!enabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'win') {
      osc.frequency.setValueAtTime(523.25, ctx.currentTime);
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.12);
      osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.24);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    } else if (type === 'error') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, ctx.currentTime);
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      osc.start();
      osc.stop(ctx.currentTime + 0.18);
    } else {
      osc.frequency.setValueAtTime(340, ctx.currentTime);
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      osc.start();
      osc.stop(ctx.currentTime + 0.06);
    }
  } catch {
    // Ignore audio context restrictions
  }
}