import { useEffect, useRef, useState } from 'react'
import type { Movie } from '../data'
import { isWatchlistMovie } from './watchlist'
import { supabase } from './supabase'
import {
  loadWatchedMovies,
  removeWatchedMovie,
  saveWatchedMovie,
  type WatchedMovie,
} from './watchedMovies'

const LOCAL_KEY = 'scenesync-watched-v1'

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isWatchedMovie(value: unknown): value is WatchedMovie {
  if (!isRecord(value)) return false
  const entry = value
  return (
    isWatchlistMovie(entry.movie) &&
    (entry.rating === null ||
      (typeof entry.rating === 'number' && Number.isInteger(entry.rating) && entry.rating >= 1 && entry.rating <= 10)) &&
    typeof entry.review === 'string' &&
    typeof entry.watched_at === 'string'
  )
}

function loadLocal(): WatchedMovie[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(LOCAL_KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter(isWatchedMovie) : []
  } catch {
    return []
  }
}

export function useWatchedMovies(userId: string | null, authLoading: boolean) {
  const [movies, setMovies] = useState<WatchedMovie[]>(loadLocal)
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const activeUserId = useRef(userId)
  activeUserId.current = userId

  useEffect(() => {
    if (authLoading) return
    let active = true
    setError('')

    if (!supabase || !userId) {
      setLoading(false)
      setLoadedUserId(null)
      setMovies(loadLocal())
      return
    }

    setLoading(true)
    setLoadedUserId(null)
    void loadWatchedMovies(userId)
      .then((remoteMovies) => {
        if (active) {
          setMovies(remoteMovies)
          setLoadedUserId(userId)
        }
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Could not load watched history.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [userId, authLoading, attempt])

  useEffect(() => {
    if (authLoading || userId) return
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(movies))
    } catch (storageError: unknown) {
      setError(storageError instanceof Error ? storageError.message : 'Could not save local watched history.')
    }
  }, [movies, userId, authLoading])

  const save = async (movie: Movie, rating: number | null, review: string) => {
    setError('')
    if (!userId || !supabase) {
      setMovies((current) => {
        const next = current.filter((item) => item.movie.id !== movie.id)
        return [{
          movie,
          rating,
          review: review.trim().slice(0, 1000),
          watched_at: new Date().toISOString().slice(0, 10),
        }, ...next]
      })
      return true
    }
    try {
      const saved = await saveWatchedMovie(userId, movie, rating, review)
      if (activeUserId.current !== userId) return false
      setMovies((current) => [
        saved,
        ...current.filter((item) => item.movie.id !== movie.id),
      ])
      return true
    } catch (saveError: unknown) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save watched movie.')
      return false
    }
  }

  const remove = async (movieId: number) => {
    setError('')
    if (!userId || !supabase) {
      setMovies((current) => current.filter((item) => item.movie.id !== movieId))
      return true
    }
    try {
      await removeWatchedMovie(userId, movieId)
      setMovies((current) => current.filter((item) => item.movie.id !== movieId))
      return true
    } catch (removeError: unknown) {
      setError(removeError instanceof Error ? removeError.message : 'Could not remove watched movie.')
      return false
    }
  }

  return {
    movies,
    loading,
    error,
    save,
    remove,
    retry: () => setAttempt((value) => value + 1),
  }
}
