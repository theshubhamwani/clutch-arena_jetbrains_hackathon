
import { supabase } from './supabase';

export type GameMode = 'reflex' | 'memory';

export type LeaderboardEntry = {
  id: number;
  nickname: string;
  game_mode: GameMode;
  score: number;
  level: number;
  created_at: string;
};

// Submit a player's score
export async function submitScore(
  nickname: string,
  gameMode: GameMode,
  score: number,
  level = 1
) {
  const cleanNickname = nickname.trim();

  if (
    cleanNickname.length < 1 ||
    cleanNickname.length > 20 ||
    !Number.isInteger(score) ||
    score < 0 ||
    !Number.isInteger(level) ||
    level < 1
  ) {
    return { success: false, error: 'Invalid score details.' };
  }

  const { error } = await supabase
    .from('leaderboard')
    .insert({
      nickname: cleanNickname,
      game_mode: gameMode,
      score,
      level
    });

  if (error) {
    console.error('Score submission failed:', error.message);
    return { success: false, error: error.message };
  }

  return { success: true, error: null };
}

// Get the top 10 players for a game mode
export async function getTopScores(gameMode: GameMode) {
  const { data, error } = await supabase
    .from('leaderboard')
    .select('id, nickname, game_mode, score, level, created_at')
    .eq('game_mode', gameMode)
    .order('score', { ascending: false })
    .order('created_at', { ascending: true })
    .limit(10);

  if (error) {
    console.error('Leaderboard fetch failed:', error.message);
    return { data: [], error: error.message };
  }

  return {
    data: (data ?? []) as LeaderboardEntry[],
    error: null
  };
}
