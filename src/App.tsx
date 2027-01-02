
import { useEffect, useRef, useState } from 'react';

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
  RefreshCw,
  LogOut,
  Copy
} from 'lucide-react';

import GameCanvas from './components/GameCanvas';
import MemoryCanvas from './components/MemoryCanvas';
import AuthScreen from './components/AuthScreen';

import type { GameStats } from './game/ReflexScene';
import type { MemoryStats } from './game/MemoryScene';

import {
  getTopScores,
  getPlayerStats,
  submitScore,
  type GameMode,
  type LeaderboardEntry
} from './lib/leaderboard';

import { supabase } from './lib/supabase';

type GamePhase =
  | 'home'
  | 'playing'
  | 'finished'
  | 'leaderboard';

type PlayerProfile = {
  id: string;
  username: string;
  created_at: string;
};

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
  // AUTHENTICATION

  const [authReady, setAuthReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [authError, setAuthError] = useState('');

  // APPLICATION

  const [phase, setPhase] = useState<GamePhase>('home');
  const [mode, setMode] = useState<GameMode>('reflex');

  const nickname = profile?.username ?? 'PLAYER';

  const [stats, setStats] = useState<GameStats>(initialStats);
  const [memoryStats, setMemoryStats] =
    useState<MemoryStats>(initialMemoryStats);

  const [soundEnabled, setSoundEnabled] = useState(true);

  // PERSONAL BESTS

  const [bestScore, setBestScore] = useState(0);
  const [bestMemoryScore, setBestMemoryScore] = useState(0);

  // RESULTS

  const [isNewRecord, setIsNewRecord] = useState(false);

  const scoreSubmittedRef = useRef(false);

  // FULL LEADERBOARD

  const [leaderboardMode, setLeaderboardMode] =
    useState<GameMode>('reflex');

  const [leaderboardEntries, setLeaderboardEntries] =
    useState<LeaderboardEntry[]>([]);

  const [leaderboardLoading, setLeaderboardLoading] =
    useState(false);

  const [leaderboardError, setLeaderboardError] = useState('');

  const [submitMessage, setSubmitMessage] = useState('');

  // HOME LEADERBOARD

  const [homeLeaderboardMode, setHomeLeaderboardMode] =
    useState<GameMode>('reflex');

  const [homeLeaderboardEntries, setHomeLeaderboardEntries] =
    useState<LeaderboardEntry[]>([]);

  const [homeLeaderboardLoading, setHomeLeaderboardLoading] =
    useState(true);

  const [homeLeaderboardError, setHomeLeaderboardError] =
    useState('');

  // LOAD PLAYER PROFILE

  useEffect(() => {
    let active = true;

    async function loadProfile(id: string) {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, username, created_at')
        .eq('id', id)
        .maybeSingle();

      if (!active) return;

      if (error) {
        setAuthError(error.message);
        setProfile(null);
        return;
      }

      if (!data) {
        setAuthError(
          'Your player profile was not found. Please contact support.'
        );
        setProfile(null);
        return;
      }

      setAuthError('');
      setProfile(data as PlayerProfile);
    }

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const id = session?.user.id ?? null;

      setUserId(id);

      if (id) {
        void loadProfile(id);
      } else {
        setProfile(null);
        setPhase('home');
      }
    });

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;

      if (error) {
        setAuthError(error.message);
      }

      const id = data.session?.user.id ?? null;

      setUserId(id);

      if (id) {
        void loadProfile(id);
      }

      setAuthReady(true);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // LOAD PLAYER PERSONAL BESTS

  useEffect(() => {
    let active = true;

    async function loadPersonalBests() {
      if (!userId) {
        setBestScore(0);
        setBestMemoryScore(0);
        return;
      }

      const result = await getPlayerStats();

      if (!active) return;

      if (result.error) {
        console.error(
          'Could not load personal bests:',
          result.error
        );
        return;
      }

      const reflexStats = result.data.find(
        (entry) => entry.game_mode === 'reflex'
      );

      const memoryStats = result.data.find(
        (entry) => entry.game_mode === 'memory'
      );

      setBestScore(reflexStats?.best_score ?? 0);
      setBestMemoryScore(memoryStats?.best_score ?? 0);
    }

    void loadPersonalBests();

    return () => {
      active = false;
    };
  }, [userId]);

  // LOAD HOME LEADERBOARD

  useEffect(() => {
    let active = true;

    async function loadHomeLeaderboard() {
      if (!userId) return;

      const result = await getTopScores(homeLeaderboardMode);

      if (!active) return;

      setHomeLeaderboardEntries(result.data);
      setHomeLeaderboardError(result.error || '');
      setHomeLeaderboardLoading(false);
    }

    void loadHomeLeaderboard();

    return () => {
      active = false;
    };
  }, [userId, homeLeaderboardMode, phase]);

  // REFRESH HOME LEADERBOARD

  const refreshHomeLeaderboard = async () => {
    setHomeLeaderboardLoading(true);
    setHomeLeaderboardError('');

    const result = await getTopScores(homeLeaderboardMode);

    setHomeLeaderboardEntries(result.data);
    setHomeLeaderboardError(result.error || '');
    setHomeLeaderboardLoading(false);
  };

  // CHANGE HOME LEADERBOARD MODE

  const changeHomeLeaderboardMode = (selectedMode: GameMode) => {
    if (selectedMode === homeLeaderboardMode) return;

    setHomeLeaderboardMode(selectedMode);
    setHomeLeaderboardLoading(true);
    setHomeLeaderboardError('');
  };

  // LOGOUT

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setAuthError(error.message);
      return;
    }

    setUserId(null);
    setProfile(null);
    setPhase('home');
  };

  // START GAME

  const startGame = (selectedMode: GameMode) => {
    setMode(selectedMode);
    setSubmitMessage('');
    setIsNewRecord(false);

    scoreSubmittedRef.current = false;

    if (selectedMode === 'reflex') {
      setStats({ ...initialStats });
    } else {
      setMemoryStats({ ...initialMemoryStats });
    }

    setPhase('playing');
  };

  // LOAD FULL LEADERBOARD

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

  // SUBMIT SCORE TO SUPABASE

  const submitFinishedScore = async (
    gameMode: GameMode,
    score: number,
    level: number
  ) => {
    setSubmitMessage(
      'Submitting your score to the global leaderboard...'
    );

    try {
      const result = await submitScore(
        gameMode,
        score,
        level
      );

      if (!result.success) {
        setSubmitMessage(
          `Score submission failed: ${result.error ?? 'Please try again.'}`
        );
        return;
      }

      setSubmitMessage(
        'Your score was successfully submitted to the global leaderboard!'
      );

      const statsResult = await getPlayerStats();

      if (!statsResult.error) {
        const reflexStats = statsResult.data.find(
          (entry) => entry.game_mode === 'reflex'
        );

        const memoryStats = statsResult.data.find(
          (entry) => entry.game_mode === 'memory'
        );

        setBestScore(reflexStats?.best_score ?? 0);
        setBestMemoryScore(memoryStats?.best_score ?? 0);
      }
    } catch (error) {
      console.error('Score submission error:', error);

      setSubmitMessage(
        'Something went wrong while submitting your score.'
      );
    }
  };

  // REFLEX GAME FINISH

  const finishReflexGame = (finalStats: GameStats) => {
    if (scoreSubmittedRef.current) return;

    scoreSubmittedRef.current = true;

    setIsNewRecord(
      finalStats.score > bestScore &&
      finalStats.score > 0
    );

    setStats(finalStats);
    setPhase('finished');

    void submitFinishedScore(
      'reflex',
      finalStats.score,
      1
    );
  };

  // MEMORY GAME FINISH

  const finishMemoryGame = (finalStats: MemoryStats) => {
    if (scoreSubmittedRef.current) return;

    scoreSubmittedRef.current = true;

    setIsNewRecord(
      finalStats.score > bestMemoryScore &&
      finalStats.score > 0
    );

    setMemoryStats(finalStats);
    setPhase('finished');

    void submitFinishedScore(
      'memory',
      finalStats.score,
      finalStats.level
    );
  };

  // BACK TO HOME

  const backToHome = () => {
    setPhase('home');
  };

  // AUTHENTICATION LOADING

  if (!authReady) {
    return (
      <main className="app">
        <section className="result-screen">
          <h2>CLUTCH ARENA</h2>
          <p>RESTORING PLAYER SESSION...</p>
        </section>
      </main>
    );
  }

  // LOGIN SCREEN

  if (!userId) {
    return <AuthScreen onAuthenticated={() => {}} />;
  }

  // PROFILE LOADING / ERROR

  if (!profile) {
    return (
      <main className="app">
        <section className="result-screen">
          <h2>PLAYER PROFILE</h2>

          <p>
            {authError || 'Loading your player profile...'}
          </p>

          <button
            className="secondary-button"
            onClick={handleLogout}
          >
            <LogOut size={18} />
            LOG OUT
          </button>
        </section>
      </main>
    );
  }

  // HOME LEADERBOARD PODIUM

  const podiumEntries = homeLeaderboardEntries.slice(0, 3);

  const remainingEntries = homeLeaderboardEntries.slice(3, 10);

  const isCurrentPlayer = (entry: LeaderboardEntry) =>
    entry.nickname.toLowerCase() === nickname.toLowerCase();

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

        <div className="player-account">
          <div>
            <strong>{profile.username}</strong>
            <small>
              UID: {profile.id.slice(0, 8)}...
            </small>
          </div>

          <button
            className="secondary-button"
            onClick={() => {
              void navigator.clipboard.writeText(profile.id);
            }}
            title="Copy full player UID"
          >
            <Copy size={15} />
          </button>

          <button
            className="secondary-button"
            onClick={handleLogout}
          >
            <LogOut size={16} />
            LOG OUT
          </button>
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
              Welcome back, {nickname}! Test your reflexes.
              Challenge your memory. Prove your skills.
            </p>

            <div className="player-profile-card">
              <span>YOUR PLAYER IDENTITY</span>
              <strong>{profile.username}</strong>
              <small>{profile.id}</small>
            </div>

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

            {/* HOME GLOBAL LEADERBOARD */}

            <section className="home-leaderboard">

              <div className="home-leaderboard-heading">

                <div>
                  <span className="section-label">
                    COMPETE WITH THE BEST
                  </span>

                  <h3>GLOBAL LEADERBOARD</h3>

                  <p>THE TOP PLAYERS IN CLUTCH ARENA</p>
                </div>

                <button
                  className="leaderboard-refresh"
                  onClick={() => {
                    void refreshHomeLeaderboard();
                  }}
                  disabled={homeLeaderboardLoading}
                  title="Refresh leaderboard"
                >
                  <RefreshCw
                    size={16}
                    className={
                      homeLeaderboardLoading
                        ? 'refresh-spinning'
                        : ''
                    }
                  />
                  <span>REFRESH</span>
                </button>

              </div>

              {/* GAME MODE TABS */}

              <div className="home-leaderboard-tabs">

                <button
                  className={`leaderboard-tab ${
                    homeLeaderboardMode === 'reflex'
                      ? 'active'
                      : ''
                  }`}
                  onClick={() =>
                    changeHomeLeaderboardMode('reflex')
                  }
                >
                  <Crosshair size={16} />
                  REFLEX RUSH
                </button>

                <button
                  className={`leaderboard-tab ${
                    homeLeaderboardMode === 'memory'
                      ? 'active'
                      : ''
                  }`}
                  onClick={() =>
                    changeHomeLeaderboardMode('memory')
                  }
                >
                  <Brain size={16} />
                  MEMORY CHALLENGE
                </button>

              </div>

              {/* LOADING */}

              {homeLeaderboardLoading && (
                <div className="home-leaderboard-message">
                  <RefreshCw
                    size={20}
                    className="refresh-spinning"
                  />
                  <p>LOADING GLOBAL RANKINGS...</p>
                </div>
              )}

              {/* ERROR */}

              {!homeLeaderboardLoading &&
                homeLeaderboardError && (
                  <div className="home-leaderboard-message">
                    <p>{homeLeaderboardError}</p>
                  </div>
                )}

              {/* EMPTY STATE */}

              {!homeLeaderboardLoading &&
                !homeLeaderboardError &&
                homeLeaderboardEntries.length === 0 && (
                  <div className="home-leaderboard-empty">
                    <Trophy size={36} />
                    <strong>NO SCORES YET</strong>
                    <span>
                      Be the first player to claim the top spot!
                    </span>
                  </div>
                )}

              {/* LEADERBOARD DATA */}

              {!homeLeaderboardLoading &&
                !homeLeaderboardError &&
                homeLeaderboardEntries.length > 0 && (
                  <>

                    {/* TOP THREE PODIUM */}

                    <div className="leaderboard-podium">

                      {podiumEntries.map((entry, index) => (
                        <div
                          className={`podium-card podium-rank-${index + 1}`}
                          key={entry.id}
                        >

                          <span className="podium-medal">
                            {index === 0
                              ? '🥇'
                              : index === 1
                                ? '🥈'
                                : '🥉'}
                          </span>

                          <span className="podium-rank-label">
                            {index === 0
                              ? '1ST PLACE'
                              : index === 1
                                ? '2ND PLACE'
                                : '3RD PLACE'}
                          </span>

                          <strong className="podium-player">
                            {entry.nickname}

                            {isCurrentPlayer(entry) && (
                              <span className="you-tag">
                                YOU
                              </span>
                            )}
                          </strong>

                          <strong className="podium-score">
                            {entry.score}
                          </strong>

                        </div>
                      ))}

                    </div>

                    {/* RANKS 4 TO 10 */}

                    {remainingEntries.length > 0 && (
                      <div className="home-leaderboard-table">

                        <div className="home-leaderboard-table-head">
                          <span>RANK</span>
                          <span>PLAYER</span>
                          <span>SCORE</span>
                        </div>

                        {remainingEntries.map((entry, index) => (
                          <div
                            className={`home-leaderboard-row ${
                              isCurrentPlayer(entry)
                                ? 'current-player-row'
                                : ''
                            }`}
                            key={entry.id}
                          >

                            <span className="home-rank-number">
                              #{index + 4}
                            </span>

                            <span className="home-player-name">
                              {entry.nickname}

                              {isCurrentPlayer(entry) && (
                                <span className="you-tag">
                                  YOU
                                </span>
                              )}
                            </span>

                            <strong className="home-player-score">
                              {entry.score}
                            </strong>

                          </div>
                        ))}

                      </div>
                    )}

                  </>
                )}

              <div className="home-leaderboard-footer">
                <span>CLUTCH ARENA RANKINGS</span>
                <span>TOP 10 PLAYERS</span>
              </div>

              <button
                className="secondary-button"
                style={{
                  width: '100%',
                  maxWidth: 'none',
                  marginTop: '18px'
                }}
                onClick={() =>
                  openLeaderboard(homeLeaderboardMode)
                }
              >
                <Trophy size={17} />
                VIEW FULL LEADERBOARD
              </button>

            </section>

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
              <p>Player: {nickname}</p>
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

          <button
            className="secondary-button"
            onClick={backToHome}
          >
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
              <p>Player: {nickname}</p>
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
        <section className="result-screen premium-results reflex-results">

          <div className="result-icon">
            <Trophy size={48} />
          </div>

          <span className="section-label">MATCH COMPLETED</span>

          <h2>GAME OVER!</h2>

          <p className="result-player">
            Player: {nickname}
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

          {isNewRecord && (
            <div className="record-celebration">
              <Trophy size={23} />

              <div>
                <strong>NEW PERSONAL BEST!</strong>
                <span>YOU JUST RAISED THE BAR!</span>
              </div>

              <Trophy size={23} />
            </div>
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
        <section className="result-screen premium-results memory-results">

          <div className="result-icon">
            <Brain size={48} />
          </div>

          <span className="section-label">
            MEMORY MATCH COMPLETED
          </span>

          <h2>GAME OVER!</h2>

          <p className="result-player">
            Player: {nickname}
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

          {isNewRecord && (
            <div className="record-celebration">
              <Trophy size={23} />

              <div>
                <strong>NEW PERSONAL BEST!</strong>
                <span>YOU JUST RAISED THE BAR!</span>
              </div>

              <Trophy size={23} />
            </div>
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

      {/* FULL GLOBAL LEADERBOARD */}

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
        <p>CLUTCH ARENA © 2027</p>
        <p>DEVELOPER: SHUBHAM WANI</p>
        <p>BUILT FOR THE NEXT GENERATION OF ESPORTS</p>
      </footer>

    </main>
  );
}
