
import { supabase } from './supabase';

// Supported game modes
export type GameMode = 'reflex' | 'memory';

// Leaderboard entry type
export type LeaderboardEntry = {
  id: number;
  nickname: string;
  game_mode: GameMode;
  score: number;
  level: number;
  created_at: string;
  user_id?: string | null;
};

// Player personal statistics
export type PlayerStats = {
  id: number;
  user_id: string;
  game_mode: GameMode;
  best_score: number;
  best_level: number;
  updated_at: string;
};

// Standard response type
export type ScoreResponse = {
  success: boolean;
  error: string | null;
};

// Submit score securely through Edge Function
export async function submitScore(
  gameMode: GameMode,
  score: number,
  level = 1
): Promise<ScoreResponse> {

  // Validate score details
  if (
    !['reflex', 'memory'].includes(gameMode) ||
    !Number.isSafeInteger(score) ||
    score < 0 ||
    !Number.isSafeInteger(level) ||
    level < 1 ||
    level > 10000
  ) {
    return {
      success: false,
      error: 'Invalid score details.',
    };
  }

  // Check authenticated session
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError || !session) {
    return {
      success: false,
      error: 'Please log in before submitting your score.',
    };
  }

  // Submit score to server-side Edge Function
  const { data, error } = await supabase.functions.invoke(
    'submit-score',
    {
      body: {
        gameMode,
        score,
        level,
      },
    }
  );

  if (error) {
    console.error('Score submission failed:', error);

    return {
      success: false,
      error: error.message || 'Could not submit score.',
    };
  }

  if (!data?.success) {
    return {
      success: false,
      error:
        data?.error ??
        data?.warning ??
        'Score submission failed.',
    };
  }

  return {
    success: true,
    error: null,
  };
}

// Fetch top 10 leaderboard entries
export async function getTopScores(gameMode: GameMode) {

  const { data, error } = await supabase
    .from('leaderboard')
    .select(
      'id, nickname, game_mode, score, level, created_at, user_id'
    )
    .eq('game_mode', gameMode)
    .order('score', { ascending: false })
    .order('created_at', { ascending: true })
    .limit(10);

  if (error) {
    console.error('Leaderboard fetch failed:', error.message);

    return {
      data: [] as LeaderboardEntry[],
      error: error.message,
    };
  }

  return {
    data: (data ?? []) as LeaderboardEntry[],
    error: null,
  };
}

// Fetch logged-in player's personal bests
export async function getPlayerStats() {

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      data: [] as PlayerStats[],
      error: 'Please log in to view your statistics.',
    };
  }

  const { data, error } = await supabase
    .from('player_stats')
    .select(
      'id, user_id, game_mode, best_score, best_level, updated_at'
    )
    .eq('user_id', user.id)
    .order('game_mode');

  if (error) {
    console.error('Player statistics fetch failed:', error.message);

    return {
      data: [] as PlayerStats[],
      error: error.message,
    };
  }

  return {
    data: (data ?? []) as PlayerStats[],
    error: null,
  };
}

// Fetch personal best for one game mode
export async function getPlayerBest(gameMode: GameMode) {

  const {
    data,
    error,
  } = await getPlayerStats();

  if (error) {
    return {
      bestScore: 0,
      bestLevel: 1,
      error,
    };
  }

  const stats = data.find(
    (entry) => entry.game_mode === gameMode
  );

  return {
    bestScore: stats?.best_score ?? 0,
    bestLevel: stats?.best_level ?? 1,
    error: null,
  };
}
