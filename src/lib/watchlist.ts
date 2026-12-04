import type { Movie } from '../data'
import { supabase } from './supabase'

function requireSupabase() {
  if (!supabase) throw new Error('Supabase is not configured.')
  return supabase
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function isWatchlistMovie(value: unknown): value is Movie {
  if (!isRecord(value) || typeof value.id !== 'number' || !Number.isSafeInteger(value.id)) {
    return false
  }
  const requiredStrings = [
    'title',
    'year',
    'genre',
    'rating',
    'runtime',
    'poster',
    'backdrop',
    'description',
    'tag',
  ]
  if (!requiredStrings.every((key) => typeof value[key] === 'string')) return false

  return (
    (value.languageCode === undefined || typeof value.languageCode === 'string') &&
    (value.languageName === undefined || typeof value.languageName === 'string') &&
    (value.accent === undefined || typeof value.accent === 'string') &&
    (value.freeAvailable === undefined || typeof value.freeAvailable === 'boolean') &&
    (value.freeProviders === undefined ||
      (Array.isArray(value.freeProviders) && value.freeProviders.every((item) => typeof item === 'string'))) &&
    (value.watchLink === undefined || typeof value.watchLink === 'string')
  )
}

export async function loadUserWatchlist(userId: string): Promise<Movie[]> {
  const { data, error } = await requireSupabase()
    .from('watchlist')
    .select('movie_id, movie_data')
    .eq('user_id', userId)

  if (error) throw new Error(error.message)

  return (data ?? []).flatMap((row) => {
    if (
      typeof row.movie_id !== 'number' ||
      !Number.isSafeInteger(row.movie_id) ||
      !isWatchlistMovie(row.movie_data) ||
      row.movie_data.id !== row.movie_id
    ) return []
    return [row.movie_data]
  })
}

export async function syncUserWatchlist(userId: string, movies: Movie[]): Promise<void> {
  const client = requireSupabase()
  const { data: existingRows, error: existingError } = await client
    .from('watchlist')
    .select('movie_id')
    .eq('user_id', userId)

  if (existingError) throw new Error(existingError.message)

  if (movies.length > 0) {
    const { error } = await client
      .from('watchlist')
      .upsert(
        movies.map((movie) => ({
          user_id: userId,
          movie_id: movie.id,
          movie_data: movie,
        })),
        { onConflict: 'user_id,movie_id' },
      )
    if (error) throw new Error(error.message)
  }

  const movieIds = new Set(movies.map((movie) => movie.id))
  const staleIds = (existingRows ?? [])
    .map((row) => row.movie_id)
    .filter((movieId): movieId is number =>
      typeof movieId === 'number' && Number.isSafeInteger(movieId) && !movieIds.has(movieId),
    )

  if (staleIds.length > 0) {
    const { error } = await client
      .from('watchlist')
      .delete()
      .eq('user_id', userId)
      .in('movie_id', staleIds)
    if (error) throw new Error(error.message)
  }
}
