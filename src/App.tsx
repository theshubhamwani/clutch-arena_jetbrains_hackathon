
import { useState } from 'react';

import {
  Zap,
  Trophy,
  Target,
  Clock,
  RotateCcw,
  Play,
  Crosshair,
  Volume2,
  VolumeX,
  Brain,
  ArrowLeft,
  RefreshCw
} from 'lucide-react';

import GameCanvas from './components/GameCanvas';
import MemoryCanvas from './components/MemoryCanvas';

import type { GameStats } from './game/ReflexScene';
import type { MemoryStats } from './game/MemoryScene';

import {
  getTopScores,
  submitScore,
  type GameMode,
  type LeaderboardEntry
} from './lib/leaderboard';

type GamePhase =
  | 'home'
  | 'playing'
  | 'finished'
  | 'leaderboard';

const initialStats: GameStats = {
  score: 0,
  hits: 0,
  misses: 0,
  timeLeft: 60,
  averageReactionTime: 0,
  currentCombo: 0,
  bestCombo: 0
};

const initialMemoryStats: MemoryStats = {
  score: 0,
  level: 1,
  bestLevel: 1,
  completedRounds: 0
};

export default function App() {
  const [phase, setPhase] = useState<GamePhase>('home');
  const [mode, setMode] = useState<GameMode>('reflex');

  const [nickname, setNickname] = useState('');

  const [stats, setStats] = useState<GameStats>(initialStats);

  const [memoryStats, setMemoryStats] =
    useState<MemoryStats>(initialMemoryStats);

  const [soundEnabled, setSoundEnabled] = useState(true);

  const [bestScore, setBestScore] = useState(() => {
    return Number(localStorage.getItem('clutch-arena-best') || 0);
  });

  const [bestMemoryScore, setBestMemoryScore] = useState(() => {
    return Number(
      localStorage.getItem('clutch-arena-memory-best') || 0
    );
  });

  // GLOBAL LEADERBOARD STATE

  const [leaderboardMode, setLeaderboardMode] =
    useState<GameMode>('reflex');

  const [leaderboardEntries, setLeaderboardEntries] =
    useState<LeaderboardEntry[]>([]);

  const [leaderboardLoading, setLeaderboardLoading] =
    useState(false);

  const [leaderboardError, setLeaderboardError] =
    useState('');

  const [submitMessage, setSubmitMessage] =
    useState('');

  // START GAME

  const startGame = (selectedMode: GameMode) => {
    setMode(selectedMode);
    setSubmitMessage('');

    if (selectedMode === 'reflex') {
      setStats({ ...initialStats });
    } else {
      setMemoryStats({ ...initialMemoryStats });
    }

    setPhase('playing');
  };

  // LOAD LEADERBOARD

  const openLeaderboard = async (selectedMode: GameMode) => {
    setLeaderboardMode(selectedMode);
    setPhase('leaderboard');
    setLeaderboardLoading(true);
    setLeaderboardError('');

    const result = await getTopScores(selectedMode);

    setLeaderboardEntries(result.data);
    setLeaderboardError(result.error || '');
    setLeaderboardLoading(false);
  };

  // REFLEX GAME FINISH

  const finishReflexGame = (finalStats: GameStats) => {
    setStats(finalStats);
    setPhase('finished');
    setSubmitMessage('Submitting score...');

    if (finalStats.score > bestScore) {
      setBestScore(finalStats.score);

      localStorage.setItem(
        'clutch-arena-best',
        String(finalStats.score)
      );
    }

    submitScore(
      nickname.trim() || 'PLAYER 1',
      'reflex',
      finalStats.score
    ).then((result) => {
      setSubmitMessage(
        result.success
          ? 'Score submitted to global leaderboard!'
          : `Score submission failed: ${result.error}`
      );
    });
  };

  // MEMORY GAME FINISH

  const finishMemoryGame = (finalStats: MemoryStats) => {
    setMemoryStats(finalStats);
    setPhase('finished');
    setSubmitMessage('Submitting score...');

    if (finalStats.score > bestMemoryScore) {
      setBestMemoryScore(finalStats.score);

      localStorage.setItem(
        'clutch-arena-memory-best',
        String(finalStats.score)
      );
    }

    submitScore(
      nickname.trim() || 'PLAYER 1',
      'memory',
      finalStats.score,
      finalStats.bestLevel
    ).then((result) => {
      setSubmitMessage(
        result.success
          ? 'Score submitted to global leaderboard!'
          : `Score submission failed: ${result.error}`
      );
    });
  };

  // BACK TO HOME

  const backToHome = () => {
    setPhase('home');
  };

  return (
    <main className="app">

      {/* HEADER */}

      <header className="topbar">

        <div className="brand">

          <div className="brand-icon">
            <Crosshair size={25} />
          </div>

          <div>
            <h1>CLUTCH ARENA</h1>
            <p>PLAY FAST. CLUTCH HARD.</p>
          </div>

        </div>

        <div className="best-score">
          <Trophy size={18} />
          <span>REFLEX BEST: {bestScore}</span>
        </div>

      </header>

      {/* HOME SCREEN */}

      {phase === 'home' && (
        <section className="home-screen">

          <div className="hero-content">

            <div className="eyebrow">
              <Zap size={15} />
              ESPORTS ARCADE CHALLENGE
            </div>

            <h2>
              READY TO
              <span> CLUTCH?</span>
            </h2>

            <p className="hero-description">
              Test your reflexes. Challenge your memory.
              Choose your game and prove your skills.
            </p>

            <input
              type="text"
              className="nickname-input"
              placeholder="ENTER YOUR GAMER TAG"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              maxLength={16}
            />

            <h3 className="mode-heading">
              SELECT YOUR GAME MODE
            </h3>

            <div className="mode-grid">

              {/* REFLEX RUSH */}

              <button
                className="mode-card"
                onClick={() => startGame('reflex')}
              >

                <div className="mode-icon">
                  <Crosshair size={35} />
                </div>

                <h3>REFLEX RUSH</h3>

                <p>
                  Test your reaction speed.
                  Hit targets and build massive combos.
                </p>

                <span className="mode-best">
                  PERSONAL BEST: {bestScore}
                </span>

                <span className="mode-play">
                  <Play size={16} fill="currentColor" />
                  PLAY NOW
                </span>

              </button>

              {/* MEMORY CHALLENGE */}

              <button
                className="mode-card memory-mode-card"
                onClick={() => startGame('memory')}
              >

                <div className="mode-icon memory-icon">
                  <Brain size={35} />
                </div>

                <h3>MEMORY CHALLENGE</h3>

                <p>
                  Memorize glowing tile sequences.
                  Test your focus and memory.
                </p>

                <span className="mode-best">
                  PERSONAL BEST: {bestMemoryScore}
                </span>

                <span className="mode-play">
                  <Play size={16} fill="currentColor" />
                  PLAY NOW
                </span>

              </button>

            </div>

            {/* GLOBAL LEADERBOARD BUTTON */}

            <button
              className="secondary-button"
              onClick={() => openLeaderboard('reflex')}
            >
              <Trophy size={19} />
              GLOBAL LEADERBOARD
            </button>

            <div className="game-info">

              <div>
                <Clock size={18} />
                <span>REFLEX: 60 SECONDS</span>
              </div>

              <div>
                <Target size={18} />
                <span>MEMORY: INFINITE LEVELS</span>
              </div>

              <div>
                <Zap size={18} />
                <span>BUILD YOUR SKILLS</span>
              </div>

            </div>

          </div>

        </section>
      )}

      {/* REFLEX RUSH GAME */}

      {phase === 'playing' && mode === 'reflex' && (
        <section className="game-screen">

          <div className="game-heading">

            <div>
              <span className="section-label">LIVE MATCH</span>
              <h2>REFLEX RUSH</h2>
              <p>Player: {nickname.trim() || 'PLAYER 1'}</p>
            </div>

            <button
              className="sound-button"
              onClick={() =>
                setSoundEnabled((current) => !current)
              }
              aria-label={
                soundEnabled ? 'Mute sound' : 'Enable sound'
              }
            >

              {soundEnabled ? (
                <Volume2 size={20} />
              ) : (
                <VolumeX size={20} />
              )}

              {soundEnabled ? 'SOUND ON' : 'SOUND OFF'}

            </button>

          </div>

          <button className="secondary-button" onClick={backToHome}>
            <ArrowLeft size={16} />
            BACK TO MODES
          </button>

          <div className="game-hud">

            <div className="hud-card">
              <Target size={18} />
              <span>SCORE</span>
              <strong>{stats.score}</strong>
            </div>

            <div className="hud-card">
              <Zap size={18} />
              <span>HITS</span>
              <strong>{stats.hits}</strong>
            </div>

            <div className="hud-card">
              <Crosshair size={18} />
              <span>MISSES</span>
              <strong>{stats.misses}</strong>
            </div>

            <div className="hud-card">
              <Zap size={18} />
              <span>COMBO</span>
              <strong>x{stats.currentCombo}</strong>
            </div>

            <div className="hud-card">
              <Trophy size={18} />
              <span>BEST STREAK</span>
              <strong>{stats.bestCombo}</strong>
            </div>

            <div className="hud-card">
              <Clock size={18} />
              <span>TIME LEFT</span>
              <strong>{stats.timeLeft}s</strong>
            </div>

            <div className="hud-card">
              <Trophy size={18} />
              <span>BEST SCORE</span>
              <strong>{bestScore}</strong>
            </div>

          </div>

          <div className="timer-track">

            <div
              className={`timer-fill ${
                stats.timeLeft <= 10 ? 'timer-danger' : ''
              }`}
              style={{
                width: `${Math.max(
                  0,
                  Math.min(100, (stats.timeLeft / 60) * 100)
                )}%`
              }}
            />

          </div>

          <GameCanvas
            onStats={setStats}
            onFinish={finishReflexGame}
            soundEnabled={soundEnabled}
          />

          <p className="game-instruction">
            CLICK THE TARGETS AS FAST AS YOU CAN!
          </p>

          <p className="combo-instruction">
            BUILD YOUR STREAK TO EARN UP TO 25 POINTS PER HIT!
          </p>

        </section>
      )}

      {/* MEMORY CHALLENGE GAME */}

      {phase === 'playing' && mode === 'memory' && (
        <section className="memory-game-screen">

          <div className="game-heading">

            <div>
              <span className="section-label">BRAIN ARENA</span>
              <h2>MEMORY CHALLENGE</h2>
              <p>Player: {nickname.trim() || 'PLAYER 1'}</p>
            </div>

            <button
              className="secondary-button"
              onClick={backToHome}
            >
              <ArrowLeft size={16} />
              BACK TO MODES
            </button>

          </div>

          <div className="game-hud">

            <div className="hud-card">
              <Trophy size={18} />
              <span>SCORE</span>
              <strong>{memoryStats.score}</strong>
            </div>

            <div className="hud-card">
              <Brain size={18} />
              <span>LEVEL</span>
              <strong>{memoryStats.level}</strong>
            </div>

            <div className="hud-card">
              <Zap size={18} />
              <span>ROUNDS WON</span>
              <strong>{memoryStats.completedRounds}</strong>
            </div>

            <div className="hud-card">
              <Trophy size={18} />
              <span>BEST SCORE</span>
              <strong>{bestMemoryScore}</strong>
            </div>

          </div>

          <MemoryCanvas
            onStats={setMemoryStats}
            onFinish={finishMemoryGame}
          />

          <p className="game-instruction">
            WATCH THE TILES AND REPEAT THE SEQUENCE!
          </p>

        </section>
      )}

      {/* REFLEX RESULTS */}

      {phase === 'finished' && mode === 'reflex' && (
        <section className="result-screen">

          <div className="result-icon">
            <Trophy size={48} />
          </div>

          <span className="section-label">MATCH COMPLETED</span>

          <h2>GAME OVER!</h2>

          <p className="result-player">
            Player: {nickname.trim() || 'PLAYER 1'}
          </p>

          <p className="leaderboard-message">
            {submitMessage}
          </p>

          <div className="final-score">
            <span>YOUR SCORE</span>
            <strong>{stats.score}</strong>
          </div>

          <div className="result-stats">

            <div>
              <Target size={20} />
              <span>HITS</span>
              <strong>{stats.hits}</strong>
            </div>

            <div>
              <Crosshair size={20} />
              <span>MISSES</span>
              <strong>{stats.misses}</strong>
            </div>

            <div>
              <Clock size={20} />
              <span>AVG REACTION</span>
              <strong>
                {Math.round(stats.averageReactionTime)}ms
              </strong>
            </div>

            <div>
              <Zap size={20} />
              <span>BEST STREAK</span>
              <strong>{stats.bestCombo}x</strong>
            </div>

          </div>

          {stats.score >= bestScore && stats.score > 0 && (
            <p className="new-record">
              NEW PERSONAL BEST!
            </p>
          )}

          <button
            className="start-button"
            onClick={() => startGame('reflex')}
          >
            <RotateCcw size={20} />
            PLAY AGAIN
          </button>

          <button
            className="secondary-button"
            onClick={() => openLeaderboard('reflex')}
          >
            <Trophy size={18} />
            VIEW LEADERBOARD
          </button>

          <button
            className="secondary-button"
            onClick={backToHome}
          >
            BACK TO MODES
          </button>

        </section>
      )}

      {/* MEMORY RESULTS */}

      {phase === 'finished' && mode === 'memory' && (
        <section className="result-screen">

          <div className="result-icon">
            <Brain size={48} />
          </div>

          <span className="section-label">
            MEMORY MATCH COMPLETED
          </span>

          <h2>GAME OVER!</h2>

          <p className="result-player">
            Player: {nickname.trim() || 'PLAYER 1'}
          </p>

          <p className="leaderboard-message">
            {submitMessage}
          </p>

          <div className="final-score">
            <span>YOUR SCORE</span>
            <strong>{memoryStats.score}</strong>
          </div>

          <div className="result-stats">

            <div>
              <Brain size={20} />
              <span>LEVEL REACHED</span>
              <strong>{memoryStats.level}</strong>
            </div>

            <div>
              <Target size={20} />
              <span>ROUNDS WON</span>
              <strong>{memoryStats.completedRounds}</strong>
            </div>

            <div>
              <Trophy size={20} />
              <span>BEST LEVEL</span>
              <strong>{memoryStats.bestLevel}</strong>
            </div>

          </div>

          {memoryStats.score >= bestMemoryScore &&
            memoryStats.score > 0 && (
              <p className="new-record">
                NEW PERSONAL BEST!
              </p>
            )}

          <button
            className="start-button"
            onClick={() => startGame('memory')}
          >
            <RotateCcw size={20} />
            PLAY AGAIN
          </button>

          <button
            className="secondary-button"
            onClick={() => openLeaderboard('memory')}
          >
            <Trophy size={18} />
            VIEW LEADERBOARD
          </button>

          <button
            className="secondary-button"
            onClick={backToHome}
          >
            BACK TO MODES
          </button>

        </section>
      )}

      {/* GLOBAL LEADERBOARD */}

      {phase === 'leaderboard' && (
        <section className="result-screen leaderboard-screen">

          <div className="result-icon">
            <Trophy size={48} />
          </div>

          <span className="section-label">
            CLUTCH ARENA GLOBAL RANKINGS
          </span>

          <h2>LEADERBOARD</h2>

          <p className="result-player">
            THE BEST PLAYERS IN THE ARENA
          </p>

          <div className="leaderboard-tabs">

            <button
              className="secondary-button"
              disabled={leaderboardMode === 'reflex'}
              onClick={() => openLeaderboard('reflex')}
            >
              <Crosshair size={17} />
              REFLEX RUSH
            </button>

            <button
              className="secondary-button"
              disabled={leaderboardMode === 'memory'}
              onClick={() => openLeaderboard('memory')}
            >
              <Brain size={17} />
              MEMORY CHALLENGE
            </button>

          </div>

          <div className="leaderboard-list">

            <div className="leaderboard-header">
              <span>RANK</span>
              <span>PLAYER</span>
              <span>SCORE</span>
            </div>

            {leaderboardLoading && (
              <p className="leaderboard-message">
                Loading leaderboard...
              </p>
            )}

            {!leaderboardLoading && leaderboardError && (
              <p className="leaderboard-message">
                {leaderboardError}
              </p>
            )}

            {!leaderboardLoading &&
              !leaderboardError &&
              leaderboardEntries.length === 0 && (
                <p className="leaderboard-message">
                  No scores yet. Be the first to claim the top spot!
                </p>
              )}

            {!leaderboardLoading &&
              !leaderboardError &&
              leaderboardEntries.map((entry, index) => (
                <div
                  className="leaderboard-row"
                  key={entry.id}
                >

                  <span className="leaderboard-rank">
                    {index === 0 ? (
                      <Trophy size={19} />
                    ) : (
                      `#${index + 1}`
                    )}
                  </span>

                  <span className="leaderboard-player">
                    {entry.nickname}
                  </span>

                  <strong className="leaderboard-score">
                    {entry.score}
                  </strong>

                </div>
              ))}

          </div>

          <button
            className="secondary-button"
            onClick={() => openLeaderboard(leaderboardMode)}
            disabled={leaderboardLoading}
          >
            <RefreshCw size={17} />
            REFRESH RANKINGS
          </button>

          <button
            className="start-button"
            onClick={backToHome}
          >
            <ArrowLeft size={18} />
            BACK TO HOME
          </button>

        </section>
      )}

      {/* FOOTER */}

      <footer className="footer">

        <p>CLUTCH ARENA © 2026</p>

        <p>DEVELOPER: SHUBHAM WANI</p>

        <p>BUILT FOR THE NEXT GENERATION OF ESPORTS</p>

      </footer>

    </main>
  );
}
