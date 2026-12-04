import { supabase } from './supabase'

export interface GameProgress {
  xp: number
  gamesPlayed: number
  correctAnswers: number
}

export interface LeaderboardEntry {
  rank: number
  displayName: string
  xp: number
  gamesPlayed: number
  correctAnswers: number
}

export const initialGameProgress: GameProgress = {
  xp: 120,
  gamesPlayed: 0,
  correctAnswers: 0,
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
}

function parseGameProgress(value: unknown): GameProgress {
  if (
    !isRecord(value) ||
    !isNonNegativeInteger(value.xp) ||
    !isNonNegativeInteger(value.games_played) ||
    !isNonNegativeInteger(value.correct_answers)
  ) {
    throw new Error('Your saved game progress has an invalid format.')
  }

  return {
    xp: value.xp,
    gamesPlayed: value.games_played,
    correctAnswers: value.correct_answers,
  }
}

export async function loadGameProgress(userId: string): Promise<GameProgress> {
  if (!supabase) throw new Error('Game progress storage is not configured.')

  const { data, error } = await supabase
    .from('game_progress')
    .select('xp, games_played, correct_answers')
    .eq('user_id', userId)
    .maybeSingle()

  if (error) throw error
  return data ? parseGameProgress(data) : initialGameProgress
}

export async function saveGameResult(
  correctAnswers: number,
  questionCount: number,
): Promise<GameProgress> {
  if (!supabase) throw new Error('Game progress storage is not configured.')

  const { data, error } = await supabase.rpc('record_game_result', {
    p_correct_answers: correctAnswers,
    p_question_count: questionCount,
  })

  if (error) throw error
  const row: unknown = Array.isArray(data) ? data[0] : null
  if (!row) throw new Error('The saved game result was not returned.')
  return parseGameProgress(row)
}

export async function loadGameLeaderboard(limit = 10): Promise<LeaderboardEntry[]> {
  if (!supabase) throw new Error('Leaderboards are not configured.')

  const { data, error } = await supabase.rpc('get_game_leaderboard', {
    p_limit: limit,
  })

  if (error) throw error
  if (!Array.isArray(data)) return []

  return data.flatMap((entry: unknown) => {
    if (!isRecord(entry)) return []
    if (
      !isNonNegativeInteger(entry.rank) ||
      typeof entry.display_name !== 'string' ||
      !isNonNegativeInteger(entry.xp) ||
      !isNonNegativeInteger(entry.games_played) ||
      !isNonNegativeInteger(entry.correct_answers)
    ) {
      return []
    }
    return [{
      rank: entry.rank,
      displayName: entry.display_name,
      xp: entry.xp,
      gamesPlayed: entry.games_played,
      correctAnswers: entry.correct_answers,
    }]
  })
}
