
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
  VolumeX
} from 'lucide-react';

import GameCanvas from './components/GameCanvas';
import type { GameStats } from './game/ReflexScene';

type GamePhase = 'home' | 'playing' | 'finished';

const initialStats: GameStats = {
  score: 0,
  hits: 0,
  misses: 0,
  timeLeft: 60,
  averageReactionTime: 0,
  currentCombo: 0,
  bestCombo: 0
};

export default function App() {
  const [phase, setPhase] = useState<GamePhase>('home');
  const [nickname, setNickname] = useState('');
  const [stats, setStats] = useState<GameStats>(initialStats);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [bestScore, setBestScore] = useState(() => {
    return Number(localStorage.getItem('clutch-arena-best') || 0);
  });

  const startGame = () => {
    setStats({ ...initialStats });
    setPhase('playing');
  };

  const finishGame = (finalStats: GameStats) => {
    setStats(finalStats);
    setPhase('finished');

    if (finalStats.score > bestScore) {
      setBestScore(finalStats.score);

      localStorage.setItem(
          'clutch-arena-best',
          String(finalStats.score)
      );
    }
  };

  const playAgain = () => {
    startGame();
  };

  return (
      <main className="app">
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
            <span>BEST: {bestScore}</span>
          </div>
        </header>

        {phase === 'home' && (
            <section className="home-screen">
              <div className="hero-content">
                <div className="eyebrow">
                  <Zap size={15} />
                  ESPORTS REFLEX CHALLENGE
                </div>

                <h2>
                  READY TO
                  <span> CLUTCH?</span>
                </h2>

                <p className="hero-description">
                  Test your reflexes. Hit targets. Beat your personal best.
                  Prove that you have what it takes to become a clutch player.
                </p>

                <input
                    type="text"
                    className="nickname-input"
                    placeholder="ENTER YOUR GAMER TAG"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    maxLength={16}
                />

                <button className="start-button" onClick={startGame}>
                  <Play size={20} fill="currentColor" />
                  START GAME
                </button>

                <div className="game-info">
                  <div>
                    <Clock size={18} />
                    <span>60 SECOND ROUND</span>
                  </div>

                  <div>
                    <Target size={18} />
                    <span>UP TO +25 POINTS</span>
                  </div>

                  <div>
                    <Zap size={18} />
                    <span>BUILD YOUR COMBO</span>
                  </div>
                </div>
              </div>
            </section>
        )}

        {phase === 'playing' && (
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
                  onFinish={finishGame}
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

        {phase === 'finished' && (
            <section className="result-screen">
              <div className="result-icon">
                <Trophy size={48} />
              </div>

              <span className="section-label">MATCH COMPLETED</span>
              <h2>GAME OVER!</h2>

              <p className="result-player">
                Player: {nickname.trim() || 'PLAYER 1'}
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

              <button className="start-button" onClick={playAgain}>
                <RotateCcw size={20} />
                PLAY AGAIN
              </button>

              <button
                  className="secondary-button"
                  onClick={() => setPhase('home')}
              >
                BACK TO HOME
              </button>
            </section>
        )}

        <footer className="footer">
          <p>CLUTCH ARENA © 2026</p>
          <p>DEVELOPER: SHUBHAM WANI</p>
          <p>BUILT FOR THE NEXT GENERATION OF ESPORTS</p>
        </footer>
      </main>
  );
}
