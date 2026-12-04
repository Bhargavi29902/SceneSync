import type { Movie } from '../data'
import { supabase } from './supabase'
import { isWatchlistMovie } from './watchlist'

export type WatchedMovie = {
  movie: Movie
  rating: number | null
  review: string
  watched_at: string
}

export async function loadWatchedMovies(userId: string): Promise<WatchedMovie[]> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { data, error } = await supabase
    .from('watched_movies')
    .select('movie_id, movie_data, rating, review, watched_at')
    .eq('user_id', userId)
    .order('watched_at', { ascending: false })

  if (error) throw new Error(error.message)
  return (data ?? []).flatMap((row) => {
    if (!isWatchlistMovie(row.movie_data) || row.movie_data.id !== row.movie_id) return []
    const rating = typeof row.rating === 'number'
      && Number.isInteger(row.rating)
      && row.rating >= 1
      && row.rating <= 10
      ? row.rating
      : null
    return [{
      movie: row.movie_data,
      rating,
      review: typeof row.review === 'string' ? row.review : '',
      watched_at: typeof row.watched_at === 'string' ? row.watched_at : '',
    }]
  })
}

export async function saveWatchedMovie(
  userId: string,
  movie: Movie,
  rating: number | null,
  review: string,
): Promise<WatchedMovie> {
  if (!supabase) throw new Error('Supabase is not configured.')
  if (rating !== null && (!Number.isInteger(rating) || rating < 1 || rating > 10)) {
    throw new Error('Choose a rating from 1 to 10.')
  }
  const cleanReview = review.trim().slice(0, 1000)
  const watchedAt = new Date().toISOString().slice(0, 10)
  const { data, error } = await supabase
    .from('watched_movies')
    .upsert({
      user_id: userId,
      movie_id: movie.id,
      movie_data: movie,
      rating,
      review: cleanReview || null,
      watched_at: watchedAt,
    }, { onConflict: 'user_id,movie_id' })
    .select('movie_id, movie_data, rating, review, watched_at')
    .single()

  if (error) throw new Error(error.message)
  if (!isWatchlistMovie(data.movie_data) || data.movie_data.id !== data.movie_id) {
    throw new Error('Supabase returned invalid watched-movie data.')
  }
  return {
    movie: data.movie_data,
    rating: typeof data.rating === 'number' ? data.rating : null,
    review: typeof data.review === 'string' ? data.review : '',
    watched_at: typeof data.watched_at === 'string' ? data.watched_at : watchedAt,
  }
}

export async function removeWatchedMovie(userId: string, movieId: number): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase
    .from('watched_movies')
    .delete()
    .eq('user_id', userId)
    .eq('movie_id', movieId)
  if (error) throw new Error(error.message)
}
