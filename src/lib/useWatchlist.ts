import { useEffect, useRef, useState } from 'react'
import { sampleMovies, type Movie } from '../data'
import { isWatchlistMovie, loadUserWatchlist, syncUserWatchlist } from './watchlist'
import { supabase } from './supabase'

const WATCHLIST_STORAGE_KEY = 'scenesync-watchlist-v2'
const LEGACY_WATCHLIST_KEY = 'scenesync-watchlist'

function loadStoredWatchlist(): Movie[] | null {
  try {
    const rawV2 = localStorage.getItem(WATCHLIST_STORAGE_KEY)
    if (rawV2) {
      const parsed: unknown = JSON.parse(rawV2)
      if (Array.isArray(parsed)) return parsed.filter(isWatchlistMovie)
    }
    const rawLegacy = localStorage.getItem(LEGACY_WATCHLIST_KEY)
    const legacyIds: unknown = rawLegacy ? JSON.parse(rawLegacy) : null
    if (Array.isArray(legacyIds) && legacyIds.every((id) => typeof id === 'number')) {
      return sampleMovies.filter((movie) => legacyIds.includes(movie.id))
    }
  } catch {
    return null
  }
  return null
}

function loadInitialWatchlist(): Movie[] {
  const storedWatchlist = loadStoredWatchlist()
  if (storedWatchlist) return storedWatchlist
  return [sampleMovies[1], sampleMovies[3]]
}

function mergeMovies(primary: Movie[], secondary: Movie[]): Movie[] {
  const movies = new Map<number, Movie>()
  for (const movie of [...primary, ...secondary]) movies.set(movie.id, movie)
  return [...movies.values()]
}

export function useWatchlist(userId: string | null, authLoading: boolean) {
  const [movies, setMovies] = useState<Movie[]>(loadInitialWatchlist)
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)
  const syncQueue = useRef<Promise<void>>(Promise.resolve())
  const activeUserId = useRef(userId)
  activeUserId.current = userId

  useEffect(() => {
    if (authLoading) return
    let active = true
    setError('')
    setLoadedUserId(null)

    if (!supabase || !userId) {
      setMovies(loadInitialWatchlist())
      return () => { active = false }
    }

    const localMovies = loadStoredWatchlist() ?? []
    setMovies(localMovies)
    void loadUserWatchlist(userId)
      .then((remoteMovies) => {
        if (!active) return
        setMovies(mergeMovies(remoteMovies, localMovies))
        setLoadedUserId(userId)
      })
      .catch((loadError: unknown) => {
        if (!active) return
        setError(loadError instanceof Error ? loadError.message : 'Could not load your saved movies.')
      })

    return () => { active = false }
  }, [userId, authLoading, loadAttempt])

  useEffect(() => {
    if (authLoading || userId || loadedUserId) return
    try {
      localStorage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(movies))
    } catch (storageError: unknown) {
      setError(storageError instanceof Error ? storageError.message : 'Could not save your local watchlist.')
    }
  }, [movies, userId, loadedUserId, authLoading])

  useEffect(() => {
    if (!supabase || !userId || loadedUserId !== userId) return
    const syncUserId = userId
    const snapshot = movies
    syncQueue.current = syncQueue.current
      .catch(() => undefined)
      .then(async () => {
        if (activeUserId.current !== syncUserId) return
        await syncUserWatchlist(syncUserId, snapshot)
        if (activeUserId.current === syncUserId) setError('')
      })
      .catch((syncError: unknown) => {
        if (activeUserId.current === syncUserId) {
          setError(syncError instanceof Error ? syncError.message : 'Could not sync your watchlist.')
        }
      })
  }, [movies, userId, loadedUserId])

  return {
    movies,
    setMovies,
    loading: Boolean(userId && loadedUserId !== userId),
    error,
    retry: () => setLoadAttempt((attempt) => attempt + 1),
  }
}
