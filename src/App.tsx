import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Clapperboard, Compass, Users, Music2, Gamepad2, Sparkles, Search, Bell,
  Plus, Play, Pause, Heart, Star, Clock3, ChevronRight, ChevronLeft, Send, WandSparkles,
  Volume2, SkipBack, SkipForward, Shuffle, Repeat2, MoreHorizontal, Trophy,
  Flame, Check, X, Copy, Bookmark, CalendarDays, MessageCircle,
  ArrowUpRight, Film, Headphones, Zap, CircleHelp, Link2, Trash2, UserRound
} from 'lucide-react'
import {
  type GameMode,
  type LanguageOption,
  type Movie,
  type Page,
  type Track,
  buildLumiReply,
  defaultLanguages,
  extraTracks,
  gameDecks,
  genreLabels,
  initialTracks,
  pastNights,
  sampleMovies,
  vibeGenreIds,
} from './data'
import AuthDialog from './components/AuthDialog'
import { useAuth } from './lib/auth'
import { supabase } from './lib/supabase'
import { useWatchRoom } from './lib/useWatchRoom'
import { useWatchlist } from './lib/useWatchlist'
import { useWatchedMovies } from './lib/useWatchedMovies'
import { useGameProgress } from './lib/useGameProgress'
import { loadProfile, updateProfile } from './lib/profile'

type RoomMovieProvider = {
  category: string
  names: string[]
}

type RoomMoviePreview = {
  cast: { name: string; character: string }[]
  providers: RoomMovieProvider[]
  watchLink: string | null
  castError: string
  providersError: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function getProviderNames(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((provider: unknown) =>
    isRecord(provider) && typeof provider.provider_name === 'string'
      ? [provider.provider_name]
      : [],
  )
}

function formatSeconds(sec: number): string {
  const mins = Math.floor(sec / 60)
  const rem = sec % 60
  return `${mins}:${String(rem).padStart(2, '0')}`
}

function App() {
  const [authOpen, setAuthOpen] = useState(false)
  const { user, status: authStatus } = useAuth()
  const initialAccountName =
    (typeof user?.user_metadata.display_name === 'string' &&
      user.user_metadata.display_name.trim()) ||
    user?.email?.split('@')[0] ||
    'Guest'
  const [profileName, setProfileName] = useState(initialAccountName)
  const [profileDraft, setProfileDraft] = useState(initialAccountName)
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileError, setProfileError] = useState('')
  const accountName = profileName
  const accountInitial = accountName.slice(0, 1).toUpperCase()
  const [page, setPage] = useState<Page>('discover')
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [genre, setGenre] = useState('All vibes')
  const [language, setLanguage] = useState('all')
  const [languages, setLanguages] = useState<LanguageOption[]>(defaultLanguages)
  const [region, setRegion] = useState('SG')
  const [freeOnly, setFreeOnly] = useState(false)
  const [catalogPage, setCatalogPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [remoteMovies, setRemoteMovies] = useState<Movie[]>([])
  const [catalogLoading, setCatalogLoading] = useState(false)
  const [catalogError, setCatalogError] = useState('')
  const [brokenPosters, setBrokenPosters] = useState<Record<number, boolean>>({})
  const [roomMovieCandidate, setRoomMovieCandidate] = useState<Movie | null>(null)
  const [roomMoviePreview, setRoomMoviePreview] = useState<RoomMoviePreview | null>(null)
  const [roomMoviePreviewLoading, setRoomMoviePreviewLoading] = useState(false)
  const [previewingRoomCreation, setPreviewingRoomCreation] = useState(false)
  const watchlist = useWatchlist(user?.id ?? null, authStatus === 'loading')
  const { movies: savedMovies, setMovies: setSavedMovies } = watchlist
  const watched = useWatchedMovies(user?.id ?? null, authStatus === 'loading')
  const gameProgress = useGameProgress(user?.id ?? null, authStatus === 'loading')
  const [watchedRating, setWatchedRating] = useState('8')
  const [watchedReview, setWatchedReview] = useState('')
  const [watchlistOnly, setWatchlistOnly] = useState(false)
  const [activeMovie, setActiveMovie] = useState<Movie>(sampleMovies[1])

  const [roomVote, setRoomVote] = useState<-1 | 1 | null>(null)
  const [roomTab, setRoomTab] = useState('Tonight')
  const [showJoin, setShowJoin] = useState(false)
  const [showCreateRoom, setShowCreateRoom] = useState(false)
  const [newRoomName, setNewRoomName] = useState('Friday, finally.')
  const [newRoomPrivate, setNewRoomPrivate] = useState(false)
  const [joinCode, setJoinCode] = useState('')
  const [roomFormError, setRoomFormError] = useState('')
  const [roomMessages, setRoomMessages] = useState<string[]>([
    'Pari: Wait, has anyone actually seen this one?',
  ])
  const [roomMessage, setRoomMessage] = useState('')
  const [roomCode, setRoomCode] = useState('SCN-482')
  const [copied, setCopied] = useState(false)
  const [shortlist, setShortlist] = useState<Movie[]>([sampleMovies[1], sampleMovies[5], sampleMovies[0]])
  const watchRoom = useWatchRoom(user?.id ?? null, accountName)
  const tmdbKey = (import.meta.env.VITE_TMDB_API_KEY as string | undefined)?.trim()
  const isTmdbV4Token = Boolean(tmdbKey && tmdbKey.startsWith('eyJ'))
  const tmdbFetch = (path: string, params?: URLSearchParams, signal?: AbortSignal) => {
    const queryParams = new URLSearchParams(params)
    const headers: Record<string, string> = {}
    if (tmdbKey) {
      if (isTmdbV4Token) {
        headers.Authorization = `Bearer ${tmdbKey}`
      } else {
        queryParams.set('api_key', tmdbKey)
      }
    }
    const qs = queryParams.toString()
    return fetch(`https://api.themoviedb.org/3/${path}${qs ? `?${qs}` : ''}`, { signal, headers })
  }

  useEffect(() => {
    if (!roomMovieCandidate) return
    let active = true
    const emptyPreview: RoomMoviePreview = {
      cast: [],
      providers: [],
      watchLink: null,
      castError: '',
      providersError: '',
    }

    setRoomMoviePreview(emptyPreview)
    setRoomMoviePreviewLoading(true)
    void (async () => {
      try {
        let tmdbMovieId = roomMovieCandidate.id
        const isRemoteMovie = remoteMovies.some((movie) => movie.id === tmdbMovieId)
        if (!isRemoteMovie) {
          if (!tmdbKey) {
            if (active) {
              setRoomMoviePreview({
                ...emptyPreview,
                castError: 'Cast details require a TMDB connection.',
                providersError: 'Streaming availability requires a TMDB connection.',
              })
            }
            return
          }

          const searchParams = new URLSearchParams({ query: roomMovieCandidate.title })
          if (/^\d{4}$/.test(roomMovieCandidate.year)) searchParams.set('year', roomMovieCandidate.year)
          const searchResponse = await tmdbFetch('search/movie', searchParams)
          if (!searchResponse.ok) throw new Error(`TMDB movie lookup failed (HTTP ${searchResponse.status}).`)
          const searchData: unknown = await searchResponse.json()
          const searchResults =
            isRecord(searchData) && Array.isArray(searchData.results) ? searchData.results : []
          const exactMatch = searchResults.find((result: unknown) =>
            isRecord(result) &&
            typeof result.title === 'string' &&
            result.title.trim().toLowerCase() === roomMovieCandidate.title.trim().toLowerCase() &&
            (roomMovieCandidate.year === 'TBA' ||
              typeof result.release_date === 'string' && result.release_date.startsWith(roomMovieCandidate.year)),
          )
          if (!isRecord(exactMatch) || typeof exactMatch.id !== 'number') {
            if (active) {
              setRoomMoviePreview({
                ...emptyPreview,
                castError: 'TMDB could not match this curated title to its cast.',
                providersError: 'TMDB could not match this curated title to streaming listings.',
              })
            }
            return
          }
          tmdbMovieId = exactMatch.id
        }

        const [creditsResponse, providersResponse] = await Promise.all([
          tmdbFetch(`movie/${tmdbMovieId}/credits`),
          tmdbFetch(`movie/${tmdbMovieId}/watch/providers`),
        ])
        const nextPreview: RoomMoviePreview = { ...emptyPreview }

        if (creditsResponse.ok) {
          const creditsData: unknown = await creditsResponse.json()
          if (isRecord(creditsData) && Array.isArray(creditsData.cast)) {
            nextPreview.cast = creditsData.cast.flatMap((person: unknown) => {
              if (!isRecord(person) || typeof person.name !== 'string') return []
              return [{
                name: person.name,
                character: typeof person.character === 'string' ? person.character : '',
              }]
            }).slice(0, 6)
          }
        } else {
          nextPreview.castError = `Cast information could not be loaded (HTTP ${creditsResponse.status}).`
        }

        if (providersResponse.ok) {
          const providersData: unknown = await providersResponse.json()
          const regionData =
            isRecord(providersData) && isRecord(providersData.results)
              ? providersData.results[region]
              : undefined
          if (isRecord(regionData)) {
            nextPreview.watchLink = typeof regionData.link === 'string' ? regionData.link : null
            const providerCategories: RoomMovieProvider[] = [
              { category: 'Subscription', names: getProviderNames(regionData.flatrate) },
              { category: 'Free', names: getProviderNames(regionData.free) },
              { category: 'With ads', names: getProviderNames(regionData.ads) },
              { category: 'Rent', names: getProviderNames(regionData.rent) },
              { category: 'Buy', names: getProviderNames(regionData.buy) },
            ]
            nextPreview.providers = providerCategories.filter((provider) => provider.names.length > 0)
          }
        } else {
          nextPreview.providersError =
            `Streaming availability could not be loaded (HTTP ${providersResponse.status}).`
        }

        if (active) setRoomMoviePreview(nextPreview)
      } catch (previewError: unknown) {
        if (active) {
          const message = previewError instanceof Error
            ? previewError.message
            : 'Could not load movie details.'
          setRoomMoviePreview({
            ...emptyPreview,
            castError: message,
            providersError: message,
          })
        }
      } finally {
        if (active) setRoomMoviePreviewLoading(false)
      }
    })()

    return () => { active = false }
  }, [roomMovieCandidate, remoteMovies, region, tmdbKey])

  useEffect(() => {
    if (watchRoom.room) {
      setRoomCode(watchRoom.room.code)
      if (watchRoom.room.current_movie) setActiveMovie(watchRoom.room.current_movie)
    } else if (supabase && !user) {
      setRoomCode('SCN-482')
    }
  }, [watchRoom.room, user])

  const roomMembers = useMemo(() => {
    const members = new Map(watchRoom.members.map((member) => [member.user_id, member]))
    for (const member of watchRoom.presence) members.set(member.user_id, member)
    return [...members.values()]
  }, [watchRoom.members, watchRoom.presence])
  const liveMovieVotes = watchRoom.votes.filter((vote) => vote.movie_id === activeMovie.id)
  const liveYesVotes = liveMovieVotes.filter((vote) => vote.vote === 1).length
  const liveNoVotes = liveMovieVotes.filter((vote) => vote.vote === -1).length
  const currentUserVote = liveMovieVotes.find((vote) => vote.user_id === user?.id)?.vote ?? null
  const activeRoomVote = watchRoom.room ? currentUserVote : roomVote
  const yesVoteCount = watchRoom.room ? liveYesVotes : roomVote === 1 ? 1 : 0
  const noVoteCount = watchRoom.room ? liveNoVotes : roomVote === -1 ? 1 : 0
  const voteWidth = watchRoom.room
    ? roomMembers.length
      ? `${Math.min(100, Math.round((liveYesVotes / roomMembers.length) * 100))}%`
      : '0%'
    : roomVote === 1 ? '75%' : '0%'

  const [queue, setQueue] = useState<Track[]>(initialTracks)
  const [playing, setPlaying] = useState(false)
  const [track, setTrack] = useState(0)
  const [trackElapsed, setTrackElapsed] = useState(0)
  const [shuffleOn, setShuffleOn] = useState(false)
  const [repeatOn, setRepeatOn] = useState(false)

  const [activeGame, setActiveGame] = useState<GameMode | null>(null)
  const [question, setQuestion] = useState(0)
  const [answer, setAnswer] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [savingGameResult, setSavingGameResult] = useState(false)

  const [chat, setChat] = useState([
    {
      from: 'lumi',
      text: 'Hey, I’m Lumi. Tell me the vibe and the people — I’ll find the film that gets everyone saying “one more”.',
    },
  ])
  const [message, setMessage] = useState('')
  const [mood, setMood] = useState('A little bit of everything')
  const [toast, setToast] = useState('')

  const toastTimerRef = useRef<number | null>(null)
  const copyTimerRef = useRef<number | null>(null)
  const lumiMessagesRef = useRef<HTMLDivElement | null>(null)
  const roomMessagesRef = useRef<HTMLDivElement | null>(null)
  const catalogRef = useRef<HTMLDivElement | null>(null)

  const notify = (text: string) => {
    setToast(text)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(''), 2400)
  }

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current)
    }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), 350)
    return () => window.clearTimeout(timer)
  }, [query])

  useEffect(() => {
    const inviteCode = new URLSearchParams(window.location.search).get('room')
    if (!inviteCode) return
    setPage('rooms')
    setShowJoin(true)
    setJoinCode(inviteCode.toUpperCase())
  }, [])

  useEffect(() => {
    if (!user) {
      setProfileName(initialAccountName)
      setProfileDraft(initialAccountName)
      setProfileError('')
      return
    }
    let active = true
    void loadProfile(user.id)
      .then((profile) => {
        if (!active || !profile) return
        setProfileName(profile.display_name || initialAccountName)
        setProfileDraft(profile.display_name || initialAccountName)
      })
      .catch((loadError: unknown) => {
        if (active) {
          setProfileError(loadError instanceof Error ? loadError.message : 'Could not load your profile.')
        }
      })
    return () => { active = false }
  }, [user?.id])

  useEffect(() => {
    setCatalogPage(1)
  }, [language, region, freeOnly, genre, debouncedQuery])

  const languageMap = useMemo(() => {
    const map = new Map<string, string>()
    for (const item of languages) {
      map.set(item.iso_639_1, item.english_name)
    }
    return map
  }, [languages])

  useEffect(() => {
    if (!tmdbKey) return
    const controller = new AbortController()
    tmdbFetch('configuration/languages', undefined, controller.signal)
      .then((res) => {
        if (!res.ok) throw new Error(`TMDB language request failed (${res.status})`)
        return res.json()
      })
      .then((data: LanguageOption[]) => {
        const pinnedCodes = new Set(defaultLanguages.map((l) => l.iso_639_1))
        const rest = data
          .filter((x) => x.iso_639_1 && !pinnedCodes.has(x.iso_639_1))
          .sort((a, b) => a.english_name.localeCompare(b.english_name))
        setLanguages([...defaultLanguages, ...rest])
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setCatalogError(
          'TMDB language list could not load. Showing built-in languages (English, Chinese, Malay, Tamil).',
        )
      })

    return () => controller.abort()
  }, [tmdbKey])

  useEffect(() => {
    if (!tmdbKey) return
    const controller = new AbortController()
    let cancelled = false

    setCatalogLoading(true)
    setCatalogError('')

    const isSearch = debouncedQuery.length > 0
    const endpoint = isSearch ? 'search/movie' : 'discover/movie'
    const params = new URLSearchParams({
      include_adult: 'false',
      page: String(catalogPage),
    })

    if (isSearch) {
      params.set('query', debouncedQuery)
      if (language !== 'all') params.set('language', language)
    } else {
      params.set('sort_by', 'popularity.desc')
      params.set('watch_region', region)
      if (language !== 'all') params.set('with_original_language', language)
      if (genre !== 'All vibes' && vibeGenreIds[genre]) {
        params.set('with_genres', String(vibeGenreIds[genre]))
      }
      if (freeOnly) params.set('with_watch_monetization_types', 'free|ads')
    }

    tmdbFetch(endpoint, params, controller.signal)
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(
            res.status === 401
              ? 'TMDB rejected the API key (401). Showing the curated multilingual catalogue (English, Chinese, Malay & Tamil) — update VITE_TMDB_API_KEY in .env for live global results.'
              : `Could not load TMDB results (HTTP ${res.status}).`,
          )
        }
        return res.json()
      })
      .then(async (data) => {
        if (cancelled) return
        setTotalPages(Math.max(1, Math.min(Number(data.total_pages || 1), 500)))
        const base: Movie[] = (data.results || []).map((m: Record<string, unknown>) => {
          const langCode = typeof m.original_language === 'string' ? m.original_language : undefined
          const genreIds = Array.isArray(m.genre_ids) ? (m.genre_ids as number[]) : []
          const posterPath = typeof m.poster_path === 'string' ? m.poster_path : ''
          const backdropPath = typeof m.backdrop_path === 'string' ? m.backdrop_path : ''
          return {
            id: Number(m.id),
            title: String(m.title || m.original_title || 'Untitled'),
            year: String(m.release_date || '').slice(0, 4) || 'TBA',
            genre: genreIds.map((id) => genreLabels[id]).filter(Boolean).join(' · ') || 'Film',
            rating: Number(m.vote_average || 0).toFixed(1),
            runtime: 'Runtime varies',
            poster: posterPath
              ? `https://image.tmdb.org/t/p/w500${posterPath}`
              : backdropPath
                ? `https://image.tmdb.org/t/p/w500${backdropPath}`
                : '',
            backdrop: backdropPath ? `https://image.tmdb.org/t/p/w1280${backdropPath}` : '',
            description: String(m.overview || 'No synopsis available.'),
            tag: 'GLOBAL CATALOGUE',
            languageCode: langCode,
          }
        })

        const enriched = await Promise.all(
          base.map(async (movie) => {
            try {
              const response = await tmdbFetch(
                `movie/${movie.id}/watch/providers`,
                undefined,
                controller.signal,
              )
              if (!response.ok) return movie
              const providerData = await response.json()
              const country = providerData.results?.[region]
              const freeProviders: string[] = [
                ...(country?.free || []),
                ...(country?.ads || []),
              ].map((p: { provider_name: string }) => p.provider_name)
              return {
                ...movie,
                freeAvailable: freeProviders.length > 0,
                freeProviders: [...new Set(freeProviders)],
                watchLink: country?.link as string | undefined,
              }
            } catch {
              return movie
            }
          }),
        )

        if (cancelled) return
        const visible = freeOnly ? enriched.filter((m) => m.freeAvailable) : enriched
        setRemoteMovies(visible)
        if (visible.length) {
          setActiveMovie((prev) =>
            visible.some((m) => m.id === prev.id) ? prev : visible[0],
          )
        }
      })
      .catch((err) => {
        if (cancelled || (err instanceof DOMException && err.name === 'AbortError')) return
        setCatalogError(
          err instanceof Error && err.message.includes('TMDB')
            ? err.message
            : 'Could not load TMDB results. Showing the curated multilingual catalogue instead.',
        )
      })
      .finally(() => {
        if (!cancelled) setCatalogLoading(false)
      })

    return () => {
      cancelled = true
      controller.abort()
    }
  }, [tmdbKey, language, region, freeOnly, genre, debouncedQuery, catalogPage])

  const catalog = useMemo(() => {
    const source = remoteMovies.length ? remoteMovies : sampleMovies
    return source.map((m) => ({
      ...m,
      languageName: m.languageCode ? languageMap.get(m.languageCode) || m.languageCode : m.languageName,
    }))
  }, [remoteMovies, languageMap])

  const savedIds = useMemo(() => new Set(savedMovies.map((m) => m.id)), [savedMovies])

  const filtered = useMemo(() => {
    const baseList = watchlistOnly ? savedMovies : catalog
    const normalizedQuery = query.trim().toLowerCase()
    return baseList.filter((m) => {
      const matchesQuery =
        !normalizedQuery ||
        m.title.toLowerCase().includes(normalizedQuery) ||
        m.genre.toLowerCase().includes(normalizedQuery) ||
        (m.languageName || '').toLowerCase().includes(normalizedQuery)
      const matchesGenre =
        genre === 'All vibes' || m.genre.toLowerCase().includes(genre.toLowerCase())
      const matchesLanguage =
        language === 'all' || m.languageCode === language
      const matchesFree = !freeOnly || Boolean(m.freeAvailable) || remoteMovies.length === 0
      return (
        matchesQuery &&
        matchesGenre &&
        matchesLanguage &&
        (watchlistOnly ? !freeOnly || Boolean(m.freeAvailable) : matchesFree)
      )
    })
  }, [watchlistOnly, savedMovies, catalog, query, genre, language, freeOnly, remoteMovies.length])

  const toggleSave = (movie: Movie) => {
    if (watchlist.loading) return
    setSavedMovies((prev) => {
      const exists = prev.some((m) => m.id === movie.id)
      if (exists) {
        notify(`Removed “${movie.title}” from watchlist`)
        return prev.filter((m) => m.id !== movie.id)
      }
      notify(`Saved “${movie.title}” to watchlist`)
      return [movie, ...prev]
    })
  }

  const clearFilters = () => {
    setQuery('')
    setGenre('All vibes')
    setLanguage('all')
    setFreeOnly(false)
    setWatchlistOnly(false)
  }

  const saveProfileName = async () => {
    if (!user) {
      setAuthOpen(true)
      setProfileError('Sign in to save profile changes.')
      return
    }
    setProfileSaving(true)
    setProfileError('')
    try {
      const profile = await updateProfile(user.id, profileDraft)
      setProfileName(profile.display_name)
      setProfileDraft(profile.display_name)
      notify('Profile updated')
    } catch (profileSaveError: unknown) {
      setProfileError(profileSaveError instanceof Error ? profileSaveError.message : 'Could not update your profile.')
    } finally {
      setProfileSaving(false)
    }
  }

  const saveActiveMovieWatched = async () => {
    const rating = Math.min(10, Math.max(1, Number(watchedRating)))
    if (!await watched.save(activeMovie, Number.isFinite(rating) ? rating : null, watchedReview)) return
    setWatchedReview('')
    notify(`Marked “${activeMovie.title}” as watched`)
  }

  const takeToRoom = (movie: Movie) => {
    setPreviewingRoomCreation(false)
    setRoomMovieCandidate(movie)
  }

  const closeRoomMoviePreview = () => {
    setRoomMovieCandidate(null)
    setPreviewingRoomCreation(false)
  }

  const addMovieToRoom = async () => {
    const movie = roomMovieCandidate
    if (!movie) return
    if (previewingRoomCreation) {
      if (supabase) {
        if (!user) {
          setAuthOpen(true)
          setRoomFormError('Sign in before creating a real watch room.')
          return
        }
        if (!newRoomName.trim()) {
          setRoomFormError('Give your room a name first.')
          return
        }
        if (!await watchRoom.create(newRoomName.trim(), newRoomPrivate, movie)) return
        setRoomVote(null)
        setShowCreateRoom(false)
        notify('Your watch room is ready to invite others.')
      } else {
        const nextCode = `SCN-${Math.floor(100 + Math.random() * 900)}`
        setRoomCode(nextCode)
        setCopied(false)
        setRoomVote(null)
        setShowCreateRoom(false)
        notify(`Local demo room ${nextCode} created. Configure Supabase for shared rooms.`)
      }
      setRoomMovieCandidate(null)
      setPreviewingRoomCreation(false)
      return
    }

    if (watchRoom.room) {
      if (watchRoom.room.owner_id !== user?.id) {
        setRoomFormError('Only the room host can put a different film on the table.')
        setRoomMovieCandidate(null)
        return
      }
      if (!await watchRoom.selectMovie(movie)) return
      setActiveMovie(movie)
      setRoomVote(null)
      setRoomFormError('')
      setRoomTab('Tonight')
      setPage('rooms')
      setRoomMovieCandidate(null)
      notify(`Switched tonight’s pick to “${movie.title}”`)
      return
    }
    setActiveMovie(movie)
    setShortlist((prev) => (prev.some((m) => m.id === movie.id) ? prev : [movie, ...prev]))
    setRoomVote(null)
    setRoomTab('Tonight')
    setPage('rooms')
    setRoomMovieCandidate(null)
    notify(`“${movie.title}” is on the table`)
  }

  const joinRoom = async () => {
    const code = joinCode.trim().toUpperCase()
    if (!/^SCN-(?:[0-9]{3}|[A-F0-9]{12})$/.test(code)) {
      setRoomFormError('Enter a valid demo code (SCN-482) or a 12-character room invite.')
      return
    }
    setRoomFormError('')
    if (supabase) {
      if (!user) {
        setAuthOpen(true)
        setRoomFormError('Sign in before joining a real watch room.')
        return
      }
      if (!/^SCN-[A-F0-9]{12}$/.test(code)) {
        setRoomFormError('This is a demo invite code. Real rooms use a 12-character invite code.')
        return
      }
      if (!await watchRoom.join(code)) return
      setRoomCode(watchRoom.room?.code ?? code)
      setCopied(false)
      setShowJoin(false)
      setJoinCode('')
      setRoomVote(null)
      notify(`Joined ${code}`)
      return
    }

    if (!/^SCN-[0-9]{3}$/.test(code)) {
      setRoomFormError('Real room invitations are unavailable until Supabase is configured.')
      return
    }
    setRoomCode(code)
    setCopied(false)
    setShowJoin(false)
    setJoinCode('')
    notify(`Joined ${code} in local demo mode`)
  }

  const createRoom = async () => {
    setRoomFormError('')
    if (supabase) {
      if (!user) {
        setAuthOpen(true)
        setRoomFormError('Sign in before creating a real watch room.')
        return
      }
      if (!newRoomName.trim()) {
        setRoomFormError('Give your room a name first.')
        return
      }
    }

    setPreviewingRoomCreation(true)
    setRoomMovieCandidate(activeMovie)
  }

  const copyRoomCode = async () => {
    try {
      await navigator.clipboard.writeText(roomCode)
    } catch (clipboardError: unknown) {
      setRoomFormError(
        clipboardError instanceof Error
          ? `Could not copy the invite code: ${clipboardError.message}`
          : 'Could not copy the invite code. Select and copy it manually.',
      )
      return
    }
    setCopied(true)
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current)
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000)
    notify('Room code copied!')
  }

  const copyRoomInvite = async () => {
    try {
      const inviteUrl = new URL(window.location.href)
      inviteUrl.searchParams.set('room', roomCode)
      await navigator.clipboard.writeText(inviteUrl.toString())
      notify('Room invite link copied!')
    } catch (clipboardError: unknown) {
      setRoomFormError(
        clipboardError instanceof Error
          ? `Could not copy the invite link: ${clipboardError.message}`
          : 'Could not copy the invite link. Copy the room code instead.',
      )
    }
  }

  const sendRoomMessage = async () => {
    const body = roomMessage.trim()
    if (!body) return
    if (watchRoom.room) {
      if (!await watchRoom.send(body)) return
      setRoomMessage('')
      return
    }
    setRoomMessages((v) => [...v, `You: ${roomMessage.trim()}`])
    setRoomMessage('')
  }

  const voteOnMovie = async (vote: -1 | 1) => {
    if (watchRoom.room) {
      if (!await watchRoom.vote(activeMovie.id, vote)) return
    }
    setRoomVote(vote)
  }

  useEffect(() => {
    if (roomMessagesRef.current) {
      roomMessagesRef.current.scrollTop = roomMessagesRef.current.scrollHeight
    }
  }, [roomMessages, roomTab])

  useEffect(() => {
    if (lumiMessagesRef.current) {
      lumiMessagesRef.current.scrollTop = lumiMessagesRef.current.scrollHeight
    }
  }, [chat])

  const currentTrack = queue[track] ?? queue[0]
  useEffect(() => {
    if (!playing || !currentTrack) return
    const timer = window.setInterval(() => {
      setTrackElapsed((prev) => {
        if (prev + 1 >= currentTrack.seconds) {
          if (repeatOn) return 0
          setTrack((idx) => {
            if (shuffleOn && queue.length > 1) {
              let nextIdx = idx
              while (nextIdx === idx) nextIdx = Math.floor(Math.random() * queue.length)
              return nextIdx
            }
            return (idx + 1) % queue.length
          })
          return 0
        }
        return prev + 1
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [playing, currentTrack, queue.length, repeatOn, shuffleOn])

  const selectTrack = (index: number, autoPlay = true) => {
    setTrack(index)
    setTrackElapsed(0)
    if (autoPlay) setPlaying(true)
  }

  const stepTrack = (direction: -1 | 1) => {
    if (!queue.length) return
    if (shuffleOn && queue.length > 1) {
      let nextIdx = track
      while (nextIdx === track) nextIdx = Math.floor(Math.random() * queue.length)
      selectTrack(nextIdx, playing)
      return
    }
    selectTrack((track + queue.length + direction) % queue.length, playing)
  }

  const addTrack = () => {
    const nextTrack = extraTracks.find((candidate) => !queue.some((t) => t.id === candidate.id))
    if (!nextTrack) {
      notify('All preview tracks are already in your queue!')
      return
    }
    setQueue((v) => [...v, nextTrack])
    notify(`${nextTrack.title} added to the shared queue`)
  }

  const removeTrack = (id: string) => {
    if (queue.length <= 1) {
      notify('Keep at least one track in the queue')
      return
    }
    const idx = queue.findIndex((t) => t.id === id)
    setQueue((prev) => prev.filter((t) => t.id !== id))
    if (idx !== -1 && idx <= track) {
      setTrack((prev) => Math.max(0, prev - (idx < prev ? 1 : 0)))
      setTrackElapsed(0)
    }
  }

  useEffect(() => {
    if (!activeGame) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveGame(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeGame])

  const startGame = (mode: GameMode) => {
    if (!gameProgress.ready) {
      notify(gameProgress.loading ? 'Loading your game progress…' : 'Retry loading your game progress before playing.')
      return
    }
    setActiveGame(mode)
    setQuestion(0)
    setAnswer(null)
    setScore(0)
  }

  const currentDeck = activeGame ? gameDecks[activeGame] : null
  const currentQuestion = currentDeck ? currentDeck.questions[question] : null

  const answerQuestion = (choice: number) => {
    if (answer !== null || !currentQuestion) return
    setAnswer(choice)
    if (choice === currentQuestion.answer) {
      setScore((s) => s + 1)
    }
  }

  const advanceQuestion = async () => {
    if (!currentDeck || savingGameResult) return
    if (question < currentDeck.questions.length - 1) {
      setQuestion((q) => q + 1)
      setAnswer(null)
    } else {
      const earned = score * 30
      setSavingGameResult(true)
      const saved = await gameProgress.recordResult(score, currentDeck.questions.length)
      setSavingGameResult(false)
      if (!saved) return
      setActiveGame(null)
      notify(`Round complete · ${score}/${currentDeck.questions.length} correct (+${earned} XP)`)
      setQuestion(0)
      setAnswer(null)
      setScore(0)
    }
  }

  const sendLumiMessage = (overrideText?: string) => {
    const raw = (overrideText ?? message).trim()
    if (!raw) return
    const reply = buildLumiReply(raw, mood, catalog)
    setChat((v) => [...v, { from: 'you', text: raw }, { from: 'lumi', text: reply }])
    if (!overrideText) setMessage('')
  }

  const nav = [
    { id: 'discover' as Page, label: 'Discover', icon: Compass },
    { id: 'myscene' as Page, label: 'My scene', icon: UserRound },
    { id: 'rooms' as Page, label: 'Watch rooms', icon: Users },
    { id: 'music' as Page, label: 'Music lounge', icon: Music2 },
    { id: 'games' as Page, label: 'Game zone', icon: Gamepad2 },
    { id: 'lumi' as Page, label: 'Ask Lumi', icon: Sparkles },
  ]

  const featuredBackdrop = activeMovie.backdrop || activeMovie.poster
  const regionLabel = {
    SG: 'Singapore',
    IN: 'India',
    US: 'United States',
    GB: 'United Kingdom',
    MY: 'Malaysia',
  }[region] || region
  const progressPercent = currentTrack
    ? Math.min(100, Math.round((trackElapsed / currentTrack.seconds) * 100))
    : 0

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button type="button" className="brand" onClick={() => setPage('discover')}>
          <div className="brand-mark">
            <Clapperboard size={19} />
          </div>
          <span>
            scene<span className="brand-accent">sync</span>
            <small>MAKE TONIGHT A SCENE</small>
          </span>
        </button>

        <div className="side-label">YOUR SPACE</div>
        <nav aria-label="Main navigation">
          {nav.map((n) => (
            <button
              type="button"
              key={n.id}
              aria-label={n.label}
              className={page === n.id ? 'nav-item active' : 'nav-item'}
              onClick={() => setPage(n.id)}
            >
              <n.icon size={18} />
              <span>{n.label}</span>
              {n.id === 'rooms' && <i className="nav-ping" />}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="invite-card">
            <div className="invite-icon">
              <Users size={16} />
            </div>
            <b>Better together.</b>
            <p>Your next favourite night starts with your people.</p>
            <button type="button" onClick={() => setPage('rooms')}>
              Invite your crew <ArrowUpRight size={14} />
            </button>
          </div>
          <button type="button" className="profile" onClick={() => setAuthOpen(true)}>
            <div className="avatar avatar-you">{accountInitial}</div>
            <div>
              <b>{accountName}</b>
              <small>
                {authStatus === 'unconfigured'
                  ? 'LOCAL MODE'
                  : user
                    ? 'ACCOUNT'
                    : 'SIGN IN'}
              </small>
            </div>
            <MoreHorizontal size={18} />
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            YOUR SPACE <span>/</span> <b>{nav.find((n) => n.id === page)?.label.toUpperCase()}</b>
          </div>
          <div className="top-actions">
            <span className="live-pill">
              <i /> YOUR NIGHT, YOUR RULES
            </span>
            <button
              type="button"
              className="icon-button"
              aria-label="Notifications"
              onClick={() => notify('You’re all caught up!')}
            >
              <Bell size={18} />
            </button>
            <button
              type="button"
              className="avatar avatar-you small-avatar"
              aria-label="Manage account"
              onClick={() => setAuthOpen(true)}
            >
              {accountInitial}
            </button>
          </div>
        </header>

        <div className="page-content">
          {page === 'discover' && (
            <section className="discover-page">
              <div className="eyebrow">
                <span className="eyebrow-line" /> FRIDAY ENERGY, ANY DAY <span className="eyebrow-line" />
              </div>

              <div className="hero-copy">
                <div>
                  <h1>
                    Find the film.
                    <br />
                    <em>Feel the night.</em>
                  </h1>
                  <p>
                    Less scrolling. More “THAT was so good.”
                    <br />
                    Your group’s next favourite is somewhere here.
                  </p>
                </div>
                <div className="hero-note">
                  <span>01 / 05</span>
                  <div className="note-rule" />
                  <small>
                    THE ART OF
                    <br />
                    PICKING TOGETHER
                  </small>
                </div>
              </div>

              <div
                className="featured"
                style={{
                  backgroundImage: featuredBackdrop
                    ? `linear-gradient(90deg,rgba(13,13,17,.97) 0%,rgba(13,13,17,.76) 42%,rgba(13,13,17,.15) 100%),url(${featuredBackdrop})`
                    : `linear-gradient(125deg, #15151b 0%, ${activeMovie.accent || '#2c2938'} 100%)`,
                }}
              >
                <div className="feature-content">
                  <span className="feature-tag">
                    <Flame size={12} /> TONIGHT&apos;S FEATURE
                  </span>
                  <h2>{activeMovie.title}</h2>
                  <div className="movie-meta">
                    <span>{activeMovie.year}</span>
                    <span>·</span>
                    <span>{activeMovie.genre}</span>
                    <span>·</span>
                    <Star size={13} fill="currentColor" />
                    <b>{activeMovie.rating}</b>
                  </div>
                  <p>{activeMovie.description}</p>
                  <div className="feature-actions">
                    <button
                      type="button"
                      className="primary-button"
                      onClick={() => takeToRoom(activeMovie)}
                    >
                      <Users size={16} /> Take it to the room
                    </button>
                    <button
                      type="button"
                      className={savedIds.has(activeMovie.id) ? 'secondary-button is-saved' : 'secondary-button'}
                      onClick={() => toggleSave(activeMovie)}
                    >
                      {savedIds.has(activeMovie.id) ? <Check size={16} /> : <Bookmark size={16} />}
                      {savedIds.has(activeMovie.id) ? 'In your list' : 'Save for later'}
                    </button>
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => {
                        setWatchedReview('')
                        setPage('myscene')
                      }}
                    >
                      <Check size={16} /> Mark watched
                    </button>
                  </div>
                </div>
                <div className="feature-index">
                  <span>SCENE / {String(activeMovie.id).padStart(2, '0')}</span>
                  <span>CURATED FOR YOUR CREW</span>
                </div>
              </div>

              <div className="section-heading" ref={catalogRef} id="catalog-section">
                <div>
                  <span className="eyebrow-mini">THE GOOD STUFF</span>
                  <h3>
                    {watchlistOnly ? 'Your saved' : 'Pick your next'}{' '}
                    <em className="catalog-heading-accent">{watchlistOnly ? 'films.' : 'obsession.'}</em>
                  </h3>
                </div>
                <div className="catalog-tools">
                  <div className="search-box">
                    <Search size={15} />
                    <input
                      aria-label="Search films"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Find a film..."
                    />
                    {query && (
                      <button
                        type="button"
                        className="clear-input-btn"
                        aria-label="Clear search"
                        onClick={() => setQuery('')}
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>
                  <select aria-label="Filter by vibe" value={genre} onChange={(e) => setGenre(e.target.value)}>
                    <option>All vibes</option>
                    <option>Drama</option>
                    <option>Comedy</option>
                    <option>Sci-fi</option>
                    <option>Animation</option>
                    <option>Mystery</option>
                    <option>Romance</option>
                    <option>Action</option>
                    <option>Thriller</option>
                  </select>
                  <select
                    aria-label="Movie language"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                  >
                    <option value="all">All languages</option>
                    {languages.map((l) => (
                      <option key={l.iso_639_1} value={l.iso_639_1}>
                        {l.english_name}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Availability country"
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                  >
                    <option value="SG">Singapore</option>
                    <option value="IN">India</option>
                    <option value="US">United States</option>
                    <option value="GB">United Kingdom</option>
                    <option value="MY">Malaysia</option>
                  </select>
                  <label className="free-toggle">
                    <input
                      type="checkbox"
                      checked={freeOnly}
                      onChange={(e) => setFreeOnly(e.target.checked)}
                    />
                    <span>Free / ad-supported</span>
                  </label>
                </div>
              </div>

              {!tmdbKey && (
                <p className="integration-note">
                  Add VITE_TMDB_API_KEY to your local environment to enable the global movie catalogue and language filters. The sample catalogue remains available without it.
                </p>
              )}
              {catalogLoading && (
                <p className="integration-note">Loading titles from the global catalogue…</p>
              )}
              {catalogError && (
                <p className="integration-note" role="status">{catalogError}</p>
              )}

              <div className="catalog-tabs">
                <button
                  type="button"
                  className={!watchlistOnly ? 'active' : ''}
                  onClick={() => setWatchlistOnly(false)}
                >
                  Discover all
                </button>
                <button
                  type="button"
                  className={watchlistOnly ? 'active' : ''}
                  onClick={() => setWatchlistOnly(true)}
                >
                  <Bookmark size={13} /> Watchlist ({savedMovies.length})
                </button>
              </div>

              <div className="movie-grid">
                {filtered.map((m) => (
                  <article className="movie-card" key={m.id}>
                    <button
                      type="button"
                      className="poster-button"
                      onClick={() => setActiveMovie(m)}
                      aria-label={`Preview ${m.title}`}
                    >
                      {m.poster && !brokenPosters[m.id] ? (
                        <img
                          src={m.poster}
                          alt={m.title}
                          loading="lazy"
                          onError={() => setBrokenPosters((prev) => ({ ...prev, [m.id]: true }))}
                        />
                      ) : (
                        <div
                          className="poster-fallback"
                          style={{
                            background: `linear-gradient(155deg, ${m.accent || '#2b2836'} 0%, #15151b 88%)`,
                          }}
                        >
                          <span className="poster-lang-badge">
                            {(m.languageName || m.languageCode || 'FILM').toUpperCase()}
                          </span>
                          <Film size={22} />
                          <strong>{m.title}</strong>
                          <small>{m.year}</small>
                        </div>
                      )}
                      <span className="poster-overlay">
                        <Play size={19} fill="currentColor" />
                      </span>
                      <span className="poster-rating">
                        <Star size={11} fill="currentColor" />
                        {m.rating}
                      </span>
                    </button>
                    <div className="movie-card-info">
                      <div>
                        <b>{m.title}</b>
                        <small>
                          {m.year} · {m.languageName || m.languageCode || m.genre}
                        </small>
                        {m.freeAvailable && (
                          <small className="free-provider-note">
                            FREE / AD-SUPPORTED · {m.freeProviders?.join(', ') || 'Provider listed'}
                            {m.watchLink && (
                              <>
                                {' '}
                                ·{' '}
                                <a href={m.watchLink} target="_blank" rel="noreferrer">
                                  Watch options
                                </a>
                              </>
                            )}
                          </small>
                        )}
                      </div>
                      <button
                        type="button"
                        className={savedIds.has(m.id) ? 'heart-button saved' : 'heart-button'}
                        disabled={watchlist.loading}
                        onClick={() => toggleSave(m)}
                        aria-label={savedIds.has(m.id) ? `Remove ${m.title} from watchlist` : `Save ${m.title} to watchlist`}
                      >
                        <Heart size={17} fill={savedIds.has(m.id) ? 'currentColor' : 'none'} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>

              {tmdbKey && !watchlistOnly && (
                <div className="catalog-pagination">
                  <button
                    type="button"
                    className="secondary-button"
                    disabled={catalogPage <= 1 || catalogLoading}
                    onClick={() => setCatalogPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft size={14} /> Previous
                  </button>
                  <span>
                    Page {catalogPage} of {totalPages}
                  </span>
                  <button
                    type="button"
                    className="secondary-button"
                    disabled={catalogPage >= totalPages || catalogLoading}
                    onClick={() => setCatalogPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next <ChevronRight size={14} />
                  </button>
                </div>
              )}

              {filtered.length === 0 && !catalogLoading && (
                <div className="empty-state">
                  <p>
                    {watchlistOnly
                      ? 'Your watchlist is empty (or hidden by active filters).'
                      : 'No films match those filters. Try another search or vibe.'}
                  </p>
                  <button type="button" className="secondary-button" onClick={clearFilters}>
                    Clear filters
                  </button>
                </div>
              )}

              <div className="saved-strip">
                <Bookmark size={16} />
                <span>
                  <b>{savedMovies.length} {savedMovies.length === 1 ? 'film' : 'films'}</b> saved to your watchlist
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setWatchlistOnly(true)
                    setQuery('')
                    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }}
                >
                  View watchlist <ChevronRight size={15} />
                </button>
              </div>
              {watchlist.loading && (
                <p className="watchlist-sync-message" role="status">
                  Loading your account watchlist…
                </p>
              )}
              {watchlist.error && (
                <p className="watchlist-sync-message" role="alert">
                  {watchlist.error}{' '}
                  <button type="button" onClick={watchlist.retry}>Try again</button>
                </p>
              )}
            </section>
          )}

          {page === 'myscene' && (
            <section className="my-scene-page">
              <div className="page-intro">
                <div>
                  <span className="eyebrow-mini">YOUR PERSONAL FILM JOURNAL</span>
                  <h1>My <em>scene.</em></h1>
                  <p>Your watched films, ratings, and the nights worth remembering.</p>
                </div>
                {!user && (
                  <button type="button" className="primary-button" onClick={() => setAuthOpen(true)}>
                    Sign in to sync <ChevronRight size={15} />
                  </button>
                )}
              </div>

              <div className="my-scene-grid">
                <section className="scene-panel profile-panel" aria-labelledby="profile-heading">
                  <span className="eyebrow-mini">YOUR PROFILE</span>
                  <h2 id="profile-heading">The name on the marquee.</h2>
                  <form
                    className="profile-edit-form"
                    onSubmit={(event) => {
                      event.preventDefault()
                      void saveProfileName()
                    }}
                  >
                    <label htmlFor="scene-profile-name">Display name</label>
                    <input
                      id="scene-profile-name"
                      autoComplete="nickname"
                      maxLength={64}
                      minLength={2}
                      value={profileDraft}
                      onChange={(event) => setProfileDraft(event.target.value)}
                      disabled={!user || profileSaving}
                    />
                    <button type="submit" className="secondary-button" disabled={!user || profileSaving}>
                      {profileSaving ? 'Saving…' : 'Save profile'}
                    </button>
                  </form>
                  {!user && <p className="scene-hint">Sign in to save your profile and sync watched movies across devices.</p>}
                  {profileError && <p className="scene-error" role="alert">{profileError}</p>}
                  {watched.error && <p className="scene-error" role="alert">{watched.error}</p>}
                </section>

                <section className="scene-panel watched-panel" aria-labelledby="watched-heading">
                  <div className="scene-section-heading">
                    <div>
                      <span className="eyebrow-mini">THE FILMS THAT STAY</span>
                      <h2 id="watched-heading">Watched history</h2>
                    </div>
                    <span className="scene-count">{watched.movies.length} FILMS</span>
                  </div>

                  <form
                    className="watched-add-form"
                    onSubmit={(event) => {
                      event.preventDefault()
                      void saveActiveMovieWatched()
                    }}
                  >
                    <div className="watched-selected-movie">
                      {activeMovie.poster && <img src={activeMovie.poster} alt="" />}
                      <div>
                        <small>ADD TO YOUR HISTORY</small>
                        <b>{activeMovie.title}</b>
                        <span>{activeMovie.year} · {activeMovie.genre}</span>
                      </div>
                    </div>
                    <label>
                      Your rating
                      <select
                        value={watchedRating}
                        onChange={(event) => setWatchedRating(event.target.value)}
                      >
                        {Array.from({ length: 10 }, (_, index) => String(index + 1)).map((rating) => (
                          <option key={rating} value={rating}>{rating} / 10</option>
                        ))}
                      </select>
                    </label>
                    <label className="watched-review-label">
                      A note (optional)
                      <textarea
                        maxLength={1000}
                        rows={2}
                        value={watchedReview}
                        onChange={(event) => setWatchedReview(event.target.value)}
                        placeholder="What did you think?"
                      />
                    </label>
                    <button type="submit" className="primary-button" disabled={watched.loading}>
                      <Check size={15} /> Add to watched
                    </button>
                  </form>

                  {watched.loading ? (
                    <p className="scene-hint" role="status">Loading your watched history…</p>
                  ) : watched.error ? (
                    <p className="scene-error" role="alert">
                      {watched.error}{' '}
                      <button type="button" onClick={watched.retry}>Try again</button>
                    </p>
                  ) : watched.movies.length === 0 ? (
                    <div className="empty-state scene-empty-state">
                      <p>Your watched list is waiting for its opening scene.</p>
                      <button type="button" className="secondary-button" onClick={() => setPage('discover')}>
                        Find a film <ChevronRight size={14} />
                      </button>
                    </div>
                  ) : (
                    <div className="watched-list">
                      {watched.movies.map((entry) => (
                        <article className="watched-entry" key={entry.movie.id}>
                          {entry.movie.poster ? (
                            <img src={entry.movie.poster} alt="" loading="lazy" />
                          ) : (
                            <div className="watched-poster-fallback"><Film size={19} /></div>
                          )}
                          <div className="watched-entry-copy">
                            <b>{entry.movie.title}</b>
                            <small>{entry.movie.year} · Watched {entry.watched_at || 'recently'}</small>
                            {entry.rating !== null && (
                              <span className="watched-rating"><Star size={13} fill="currentColor" /> {entry.rating}/10</span>
                            )}
                            {entry.review && <p>{entry.review}</p>}
                          </div>
                          <button
                            type="button"
                            className="icon-button"
                            aria-label={`Remove ${entry.movie.title} from watched history`}
                            onClick={() => void watched.remove(entry.movie.id)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </article>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </section>
          )}

          {page === 'rooms' && (
            <section className="rooms-page">
              <div className="page-intro">
                <div>
                  <span className="eyebrow-mini">THE GROUP CHAT, BUT BETTER</span>
                  <h1>
                    Watch <em>together.</em>
                  </h1>
                  <p>One room. A hundred opinions. One very good movie night.</p>
                </div>
                <div className="room-head-actions">
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => setShowJoin((v) => !v)}
                  >
                    <Link2 size={15} /> Join a room
                  </button>
                  <button
                    type="button"
                    className="primary-button"
                    onClick={() => setShowCreateRoom((open) => !open)}
                    disabled={watchRoom.loading}
                  >
                    <Plus size={16} /> Create a room
                  </button>
                </div>
              </div>

              {showCreateRoom && (
                <form
                  className="join-room-panel room-create-panel"
                  onSubmit={(event) => {
                    event.preventDefault()
                    void createRoom()
                  }}
                >
                  <label>
                    Room name
                    <input
                      aria-label="Room name"
                      maxLength={80}
                      onChange={(event) => setNewRoomName(event.target.value)}
                      required
                      value={newRoomName}
                    />
                  </label>
                  {supabase && (
                    <label className="room-private-toggle">
                      <input
                        checked={newRoomPrivate}
                        onChange={(event) => setNewRoomPrivate(event.target.checked)}
                        type="checkbox"
                      />
                      Private invite-only room
                    </label>
                  )}
                  <button type="submit" className="primary-button" disabled={watchRoom.loading}>
                    <Plus size={14} /> {watchRoom.loading ? 'Creating…' : 'Create room'}
                  </button>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label="Cancel room creation"
                    onClick={() => setShowCreateRoom(false)}
                  >
                    <X size={16} />
                  </button>
                </form>
              )}

              {showJoin && (
                <form className="join-room-panel" onSubmit={(event) => {
                  event.preventDefault()
                  void joinRoom()
                }}>
                  <input
                    aria-label="Room code"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value)}
                    placeholder={supabase ? 'Room code e.g. SCN-1A2B3C4D5E6F' : 'Demo room code e.g. SCN-482'}
                  />
                  <button type="submit" className="primary-button" disabled={watchRoom.loading}>
                    {watchRoom.loading ? 'Joining…' : 'Join room'} <ChevronRight size={14} />
                  </button>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label="Close join panel"
                    onClick={() => setShowJoin(false)}
                  >
                    <X size={16} />
                  </button>
                </form>
              )}

              {(roomFormError || watchRoom.error) && (
                <p className="room-error" role="alert">{roomFormError || watchRoom.error}</p>
              )}
              {watchRoom.room ? (
                <div className={watchRoom.connected ? 'room-connection connected' : 'room-connection'}>
                  {watchRoom.connected
                    ? 'Connected to your shared Supabase room.'
                    : 'Room is saved. Connecting to live updates…'}
                  <button type="button" onClick={() => {
                    watchRoom.close()
                    setRoomCode('SCN-482')
                    setRoomVote(null)
                  }}>Disconnect</button>
                </div>
              ) : (
                <div className="room-connection demo-connection">
                  Local preview only — room activity is not shared or saved.
                </div>
              )}

              <div className="room-layout">
                <div className="room-main">
                  <div className="room-topline">
                    <div>
                      <span className={watchRoom.connected ? 'live-pill' : 'live-pill room-demo-pill'}>
                        <i /> {watchRoom.connected ? 'ROOM IS LIVE' : 'LOCAL PREVIEW'}
                      </span>
                      <h2>{watchRoom.room?.name || 'Friday, finally.'}</h2>
                      <p>
                        {watchRoom.room?.is_private ? 'PRIVATE ROOM' : watchRoom.room ? 'PUBLIC ROOM' : 'DEMO ROOM'}
                        <span>·</span>
                        {watchRoom.room
                          ? `${roomMembers.length} ${roomMembers.length === 1 ? 'MEMBER' : 'MEMBERS'}`
                          : 'SAMPLE ACTIVITY'}
                      </p>
                    </div>
                    <div className="room-code">
                      <small>ROOM CODE</small>
                      <b>{roomCode}</b>
                      <button type="button" onClick={() => void copyRoomCode()}>
                        {copied ? <Check size={13} /> : <Copy size={13} />} {copied ? 'COPIED' : 'COPY'}
                      </button>
                    </div>
                  </div>

                  <div className="member-row">
                    {watchRoom.room ? (
                      <>
                        <div className="avatar-stack" aria-label={`${roomMembers.length} room members`}>
                          {roomMembers.slice(0, 5).map((member, index) => (
                            <div
                              className={`avatar ${['av1', 'av2', 'av3', 'av4'][index % 4]}`}
                              key={member.user_id}
                              title={member.display_name}
                            >
                              {member.display_name.slice(0, 1).toUpperCase()}
                            </div>
                          ))}
                        </div>
                        <span>
                          {roomMembers.map((member) => member.display_name).join(', ') || 'Loading members…'}
                        </span>
                      </>
                    ) : (
                      <span>Local demo participants are not connected.</span>
                    )}
                    <button
                      type="button"
                      onClick={() => void copyRoomInvite()}
                    >
                      <Plus size={14} /> Copy invite
                    </button>
                  </div>

                  <div className="room-tabs">
                    {['Tonight', 'The shortlist', 'Room chat', 'Past nights'].map((t) => (
                      <button
                        type="button"
                        key={t}
                        className={roomTab === t ? 'selected' : ''}
                        onClick={() => setRoomTab(t)}
                      >
                        {t}
                        {t === 'The shortlist' ? ` (${shortlist.length})` : ''}
                      </button>
                    ))}
                  </div>

                  {roomTab === 'Tonight' && (
                    <>
                      <div className="vote-feature">
                        {activeMovie.poster && !brokenPosters[activeMovie.id] ? (
                          <img
                            src={activeMovie.poster}
                            alt={activeMovie.title}
                            onError={() => setBrokenPosters((prev) => ({ ...prev, [activeMovie.id]: true }))}
                          />
                        ) : (
                          <div className="poster-fallback vote-poster-fallback">
                            <Film size={20} />
                            <strong>{activeMovie.title}</strong>
                            <small>{activeMovie.year}</small>
                          </div>
                        )}
                        <div className="vote-details">
                          <span className="eyebrow-mini">CURRENTLY ON THE TABLE</span>
                          <h3>{activeMovie.title}</h3>
                          <p>
                            {activeMovie.genre} · {activeMovie.runtime}
                          </p>
                          <div className="vote-meter">
                            <span
                              style={{
                                width: voteWidth,
                              }}
                            />
                          </div>
                          <small>
                            {watchRoom.room
                              ? `${yesVoteCount} yes · ${noVoteCount} no · ${liveMovieVotes.length} of ${roomMembers.length} voted`
                              : `Local demo vote · ${activeRoomVote === 1 ? 'you’re in' : activeRoomVote === -1 ? 'you passed' : 'cast a preview vote'}`}
                          </small>
                          <div className="vote-actions">
                            <button
                              type="button"
                              className={activeRoomVote === 1 ? 'vote-yes chosen' : 'vote-yes'}
                              onClick={() => void voteOnMovie(1)}
                            >
                              <Heart size={15} fill="currentColor" /> I&apos;m in
                            </button>
                            <button
                              type="button"
                              className={activeRoomVote === -1 ? 'vote-no chosen' : 'vote-no'}
                              onClick={() => void voteOnMovie(-1)}
                            >
                              <X size={15} /> Not tonight
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="room-bottom-note">
                        <MessageCircle size={16} />
                        <span>
                          {watchRoom.room && watchRoom.messages.length > 0
                            ? <>
                              <b>{watchRoom.messages[watchRoom.messages.length - 1].sender_name}:</b> “
                              {watchRoom.messages[watchRoom.messages.length - 1].body}”
                            </>
                            : watchRoom.room
                              ? 'No messages yet. Start the conversation.'
                              : <>
                                <b>{roomMessages[roomMessages.length - 1]?.split(':')[0] || 'Demo'}:</b> “
                                {roomMessages[roomMessages.length - 1]?.split(':').slice(1).join(':').trim() ||
                                  'Local sample message — no one else can see this.'}
                                ”
                              </>
                          }
                        </span>
                        <button type="button" onClick={() => setRoomTab('Room chat')}>
                          Open chat <ChevronRight size={14} />
                        </button>
                      </div>
                    </>
                  )}

                  {roomTab === 'The shortlist' && (
                    <div className="shortlist-panel">
                      {shortlist.length === 0 ? (
                        <div className="empty-state">
                          Your crew’s shortlist is empty. Pick a film in Discover and hit “Take it to the room”.
                        </div>
                      ) : (
                        shortlist.map((m) => (
                          <div className="shortlist-item" key={m.id}>
                            <div>
                              <b>{m.title}</b>
                              <small>
                                {m.year} · {m.genre}
                              </small>
                            </div>
                            <div className="shortlist-actions">
                              <button
                                type="button"
                                className="secondary-button"
                                disabled={Boolean(watchRoom.room && watchRoom.room.owner_id !== user?.id)}
                                onClick={() => takeToRoom(m)}
                              >
                                Put on table
                              </button>
                              <button
                                type="button"
                                className="icon-button"
                                aria-label={`Remove ${m.title} from shortlist`}
                                onClick={() =>
                                  setShortlist((prev) => prev.filter((item) => item.id !== m.id))
                                }
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {roomTab === 'Room chat' && (
                    <div className="room-chat">
                      <div className="room-chat-messages" ref={roomMessagesRef}>
                        {watchRoom.room
                          ? watchRoom.messages.map((message) => (
                            <p key={message.id}>
                              <b>{message.sender_name}:</b> {message.body}
                            </p>
                          ))
                          : roomMessages.map((message, index) => (
                            <p key={`${index}-${message}`}>{message}</p>
                          ))}
                        {watchRoom.room && watchRoom.messages.length === 0 && (
                          <p className="room-chat-empty">No messages yet. Start the conversation.</p>
                        )}
                      </div>
                      <div className="room-chat-compose">
                        <input
                          aria-label="Room chat message"
                          value={roomMessage}
                          onChange={(e) => setRoomMessage(e.target.value)}
                          maxLength={1000}
                          onKeyDown={(e) => e.key === 'Enter' && void sendRoomMessage()}
                          placeholder="Message your crew…"
                        />
                        <button
                          type="button"
                          aria-label="Send room message"
                          disabled={!roomMessage.trim()}
                          onClick={() => void sendRoomMessage()}
                        >
                          <Send size={15} />
                        </button>
                      </div>
                      {!watchRoom.room && (
                        <small className="room-chat-demo-note">
                          Preview messages stay in this browser session; they are not sent to anyone.
                        </small>
                      )}
                    </div>
                  )}

                  {roomTab === 'Past nights' && (
                    <div className="past-nights-list">
                      {pastNights.map((night) => (
                        <div className="past-night-card" key={night.title}>
                          <div>
                            <small>{night.date}</small>
                            <b>{night.title}</b>
                          </div>
                          <div className="past-night-meta">
                            <span>{night.votes}</span>
                            <b>{night.rating}</b>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <aside className="room-aside">
                  <div className="aside-heading">
                    <span className="eyebrow-mini">THE NIGHT PLAN</span>
                    <CalendarDays size={17} />
                  </div>
                  <h3>Make it a whole thing.</h3>
                  <p>Pick a date, sort the snacks, and let the night happen.</p>
                  <button
                    type="button"
                    className="outline-wide"
                    onClick={() => notify('Scheduling is coming with calendar integration.')}
                  >
                    Plan the night <ArrowUpRight size={15} />
                  </button>
                  <div className="crew-vibe">
                    <span className="eyebrow-mini">YOUR CREW&apos;S VIBE</span>
                    <div className="vibe-row">
                      <span>Comedy</span>
                      <b>82%</b>
                    </div>
                    <div className="vibe-bar">
                      <i style={{ width: '82%' }} />
                    </div>
                    <div className="vibe-row">
                      <span>Sci-fi</span>
                      <b>64%</b>
                    </div>
                    <div className="vibe-bar">
                      <i style={{ width: '64%' }} />
                    </div>
                    <div className="vibe-row">
                      <span>Thriller</span>
                      <b>48%</b>
                    </div>
                    <div className="vibe-bar">
                      <i style={{ width: '48%' }} />
                    </div>
                  </div>
                </aside>
              </div>
            </section>
          )}

          {page === 'music' && (
            <section className="music-page">
              <div className="music-hero">
                <div className="music-art">
                  <div className="art-orbit orbit-one" />
                  <div className="art-orbit orbit-two" />
                  <div className="art-sun" />
                  <span>
                    SCENE
                    <br />
                    SOUNDS
                  </span>
                </div>
                <div className="music-intro">
                  <span className="eyebrow-mini">THE OFFICIAL PRE-SHOW</span>
                  <h1>
                    Set the <em>tone.</em>
                  </h1>
                  <p>A shared soundtrack for the moments before the opening credits.</p>
                  <div className="playlist-meta">
                    <span>CURATED BY YOUR CREW</span>
                    <span>·</span>
                    <span>{queue.length} TRACKS</span>
                    <span>·</span>
                    <span>MOOD: GOLDEN HOUR</span>
                  </div>
                  <button
                    type="button"
                    className="primary-button"
                    onClick={() => setPlaying((p) => !p)}
                  >
                    {playing ? <Pause size={16} /> : <Play size={16} fill="currentColor" />}
                    {playing ? ' Pause vibe' : ' Play the vibe'}
                  </button>
                </div>
              </div>

              <div className="playlist-head">
                <div>
                  <span className="eyebrow-mini">ON THE AUX</span>
                  <h2>The pre-movie ritual</h2>
                </div>
                <button type="button" className="secondary-button" onClick={addTrack}>
                  <Plus size={15} /> Add a track
                </button>
              </div>

              <div className="track-list">
                {queue.map((t, i) => (
                  <div
                    className={track === i && playing ? 'track-row active-track' : 'track-row'}
                    key={t.id}
                  >
                    <span className="track-num">
                      {track === i && playing ? <Volume2 size={14} /> : String(i + 1).padStart(2, '0')}
                    </span>
                    <div className={`track-art ${t.tone}`}>
                      <Music2 size={17} />
                    </div>
                    <div className="track-name">
                      <b>{t.title}</b>
                      <small>{t.artist}</small>
                    </div>
                    <span className="track-added">{t.addedBy}</span>
                    <span className="track-time">{t.time}</span>
                    <button
                      type="button"
                      className="icon-button"
                      onClick={() => selectTrack(i, true)}
                      aria-label={`Play ${t.title}`}
                    >
                      <Play size={14} />
                    </button>
                    {queue.length > 1 && (
                      <button
                        type="button"
                        className="icon-button"
                        onClick={() => removeTrack(t.id)}
                        aria-label={`Remove ${t.title} from queue`}
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="player-bar">
                <div className="player-current">
                  <div className={`track-art ${currentTrack?.tone || 'rose'}`}>
                    <Music2 size={15} />
                  </div>
                  <div>
                    <b>{currentTrack?.title || 'Choose a track'}</b>
                    <small>{currentTrack?.artist || 'Your shared queue'}</small>
                  </div>
                </div>
                <div className="player-controls">
                  <div>
                    <button
                      type="button"
                      className={shuffleOn ? 'control-active' : ''}
                      aria-label="Toggle shuffle"
                      aria-pressed={shuffleOn}
                      onClick={() => setShuffleOn((s) => !s)}
                    >
                      <Shuffle size={14} />
                    </button>
                    <button type="button" aria-label="Previous track" onClick={() => stepTrack(-1)}>
                      <SkipBack size={16} />
                    </button>
                    <button
                      type="button"
                      className="player-play"
                      aria-label={playing ? 'Pause' : 'Play'}
                      onClick={() => setPlaying((p) => !p)}
                    >
                      {playing ? <Pause size={15} /> : <Play size={15} fill="currentColor" />}
                    </button>
                    <button type="button" aria-label="Next track" onClick={() => stepTrack(1)}>
                      <SkipForward size={16} />
                    </button>
                    <button
                      type="button"
                      className={repeatOn ? 'control-active' : ''}
                      aria-label="Toggle repeat"
                      aria-pressed={repeatOn}
                      onClick={() => setRepeatOn((r) => !r)}
                    >
                      <Repeat2 size={14} />
                    </button>
                  </div>
                  <div className="progress-row">
                    <span>{formatSeconds(trackElapsed)}</span>
                    <div className="fake-progress">
                      <i style={{ width: `${progressPercent}%` }} />
                    </div>
                    <span>{currentTrack?.time || '0:00'}</span>
                  </div>
                </div>
                <div className="player-volume">
                  <Volume2 size={16} />
                  <div className="volume-line" />
                </div>
              </div>
              <p className="integration-note">
                <Headphones size={14} /> Preview queue timer only · Connect Spotify Web API for live audio playback.
              </p>
            </section>
          )}

          {page === 'games' && (
            <section className="games-page">
              <div className="games-heading">
                <div>
                  <span className="eyebrow-mini">FRIENDLY COMPETITION, UNFRIENDLY BRAGGING</span>
                  <h1>
                    Roll the <em>credits.</em>
                  </h1>
                  <p>Settle absolutely nothing. Have an excellent time doing it.</p>
                </div>
                <div className="streak-card">
                  <Flame size={20} />
                  <div>
                    <b>{gameProgress.progress.gamesPlayed}</b>
                    <small>ROUNDS PLAYED · {gameProgress.progress.xp} XP</small>
                  </div>
                </div>
              </div>
              {gameProgress.error && (
                <p className="watchlist-sync-message" role="alert">
                  {gameProgress.error}
                  <button type="button" onClick={gameProgress.retry}>Retry</button>
                </p>
              )}

              <div className="game-achievements" aria-label="Game achievements">
                {[
                  {
                    name: 'First Scene',
                    detail: 'Complete your first round',
                    unlocked: gameProgress.progress.gamesPlayed >= 1,
                  },
                  {
                    name: 'Sharp Eye',
                    detail: 'Answer 5 questions correctly',
                    unlocked: gameProgress.progress.correctAnswers >= 5,
                  },
                  {
                    name: 'Scene Veteran',
                    detail: 'Complete 10 rounds',
                    unlocked: gameProgress.progress.gamesPlayed >= 10,
                  },
                  {
                    name: 'XP Collector',
                    detail: 'Earn 300 XP',
                    unlocked: gameProgress.progress.xp >= 300,
                  },
                ].map((achievement) => (
                  <div
                    key={achievement.name}
                    className={`achievement-card ${achievement.unlocked ? 'unlocked' : ''}`}
                  >
                    <span>{achievement.unlocked ? <Check size={14} /> : <Trophy size={14} />}</span>
                    <div>
                      <b>{achievement.name}</b>
                      <small>{achievement.detail}</small>
                    </div>
                  </div>
                ))}
              </div>

              <div className="leaderboard-section">
                <div className="leaderboard-heading">
                  <div>
                    <span className="eyebrow-mini">CINEMA CHAMPIONS</span>
                    <h2>Leaderboard</h2>
                  </div>
                  <Trophy size={18} />
                </div>
                {!user ? (
                  <p className="integration-note">Sign in to view and enter the account leaderboard.</p>
                ) : gameProgress.leaderboardLoading ? (
                  <p className="integration-note">Loading rankings…</p>
                ) : gameProgress.leaderboardError ? (
                  <p className="watchlist-sync-message" role="alert">
                    {gameProgress.leaderboardError}
                  </p>
                ) : gameProgress.leaderboard.length === 0 ? (
                  <p className="integration-note">No leaderboard scores yet. Complete a round to set the first score.</p>
                ) : (
                  <ol className="leaderboard-list">
                    {gameProgress.leaderboard.map((entry) => (
                      <li key={`${entry.rank}-${entry.displayName}`} className={entry.rank === 1 ? 'leaderboard-first' : ''}>
                        <span className="leaderboard-rank">#{entry.rank}</span>
                        <b>{entry.displayName}</b>
                        <small>{entry.gamesPlayed} rounds · {entry.correctAnswers} correct</small>
                        <strong>{entry.xp} XP</strong>
                      </li>
                    ))}
                  </ol>
                )}
              </div>

              <div className="game-feature">
                <div className="game-feature-copy">
                  <span className="feature-tag">
                    <Zap size={12} /> CREW FAVOURITE
                  </span>
                  <h2>
                    Movie
                    <br />
                    <em>trivia night.</em>
                  </h2>
                  <p>Five questions. One winner. Eternal bragging rights.</p>
                  <div className="game-stats">
                    <span>
                      <CircleHelp size={14} /> {gameDecks.trivia.questions.length} QUESTIONS
                    </span>
                    <span>
                      <Clock3 size={14} /> ~2 MIN
                    </span>
                    <span>
                      <Trophy size={14} /> 150 XP
                    </span>
                  </div>
                  <button
                    type="button"
                    className="primary-button"
                    onClick={() => startGame('trivia')}
                  >
                    <Play size={15} fill="currentColor" /> Play now
                  </button>
                </div>
                <div className="trivia-art">
                  <div className="trivia-disc disc-a" />
                  <div className="trivia-disc disc-b" />
                  <div className="trivia-star">✳</div>
                  <span>
                    SCENE
                    <br />
                    IT?
                  </span>
                </div>
              </div>

              <div className="game-grid">
                <button type="button" className="game-tile" onClick={() => startGame('guess')}>
                  <span className="tile-icon pink">
                    <Film />
                  </span>
                  <b>Guess the Movie</b>
                  <small>Decode the plot clues.</small>
                  <ChevronRight size={17} />
                </button>
                <button type="button" className="game-tile" onClick={() => startGame('emoji')}>
                  <span className="tile-icon yellow">✳</span>
                  <b>Emoji Challenge</b>
                  <small>Films, but make it emojis.</small>
                  <ChevronRight size={17} />
                </button>
                <button type="button" className="game-tile" onClick={() => startGame('connections')}>
                  <span className="tile-icon blue">
                    <Users />
                  </span>
                  <b>Actor Connections</b>
                  <small>Six degrees of cinema.</small>
                  <ChevronRight size={17} />
                </button>
              </div>

              {activeGame && currentDeck && currentQuestion && (
                <div
                  className="modal-backdrop"
                  role="dialog"
                  aria-modal="true"
                  aria-label={currentDeck.title}
                >
                  <div className="quiz-modal">
                    <div className="quiz-top">
                      <span className="eyebrow-mini">
                        {currentDeck.title} · QUESTION {question + 1}/{currentDeck.questions.length}
                      </span>
                      <button
                        type="button"
                        className="icon-button"
                        aria-label="Close game"
                        onClick={() => setActiveGame(null)}
                      >
                        <X />
                      </button>
                    </div>
                    <div className="quiz-progress">
                      <i
                        style={{
                          width: `${((question + 1) / currentDeck.questions.length) * 100}%`,
                        }}
                      />
                    </div>
                    <h2>{currentQuestion.q}</h2>
                    <div className="quiz-options">
                      {currentQuestion.opts.map((o, i) => (
                        <button
                          type="button"
                          key={o}
                          disabled={answer !== null}
                          className={
                            answer === null
                              ? ''
                              : i === currentQuestion.answer
                                ? 'correct'
                                : i === answer
                                  ? 'incorrect'
                                  : ''
                          }
                          onClick={() => answerQuestion(i)}
                        >
                          {o}
                          {answer !== null && i === currentQuestion.answer && <Check size={16} />}
                        </button>
                      ))}
                    </div>
                    {answer !== null && (
                      <div className="quiz-feedback">
                        <b>
                          {answer === currentQuestion.answer
                            ? 'That’s right!'
                            : 'Not quite — now you know.'}
                        </b>
                        <p>{currentQuestion.why}</p>
                        <button
                          type="button"
                          className="primary-button"
                          onClick={advanceQuestion}
                          disabled={savingGameResult}
                        >
                          {savingGameResult
                            ? 'Saving score…'
                            : question === currentDeck.questions.length - 1
                            ? 'Finish game'
                            : 'Next question'}{' '}
                          {!savingGameResult && <ChevronRight size={15} />}
                        </button>
                        {gameProgress.error && (
                          <p className="watchlist-sync-message" role="alert">
                            {gameProgress.error} Select the button to retry saving.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </section>
          )}

          {page === 'lumi' && (
            <section className="lumi-page">
              <div className="lumi-header">
                <div className="lumi-orb">
                  <Sparkles size={25} />
                </div>
                <div>
                  <span className="eyebrow-mini">YOUR PERSONAL FILM FRIEND</span>
                  <h1>
                    Meet <em>Lumi.</em>
                  </h1>
                  <p>Part film nerd. Part mind reader. All good vibes.</p>
                </div>
                <span className="lumi-online">
                  <i /> HERE FOR THE PLOT
                </span>
              </div>

              <div className="chat-panel">
                <div className="chat-top">
                  <div className="lumi-mini-orb">
                    <Sparkles size={15} />
                  </div>
                  <div>
                    <b>Lumi</b>
                    <small>YOUR CINEMA SIDEKICK</small>
                  </div>
                  <span>✦</span>
                </div>
                <div className="chat-messages" ref={lumiMessagesRef}>
                  {chat.map((c, i) => (
                    <div
                      className={`chat-line ${c.from === 'you' ? 'from-you' : 'from-lumi'}`}
                      key={i}
                    >
                      {c.from === 'lumi' && (
                        <div className="chat-avatar">
                          <Sparkles size={14} />
                        </div>
                      )}
                      <div className="chat-bubble">{c.text}</div>
                    </div>
                  ))}
                </div>
                <div className="mood-picks">
                  <span>SET THE MOOD</span>
                  {[
                    'A little bit of everything',
                    'Make us laugh',
                    'Mind-bending',
                    'Feel all the feelings',
                  ].map((m) => (
                    <button
                      type="button"
                      key={m}
                      className={mood === m ? 'picked' : ''}
                      onClick={() => setMood(m)}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <div className="chat-compose">
                  <input
                    aria-label="Message Lumi"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && sendLumiMessage()}
                    placeholder="Tell Lumi who's watching and what you're feeling..."
                  />
                  <button type="button" onClick={() => sendLumiMessage()} aria-label="Send message">
                    <Send size={17} />
                  </button>
                </div>
                <small className="demo-note">
                  <WandSparkles size={13} /> Lumi preview · uses your selected mood and catalogue locally in this prototype.
                </small>
              </div>

              <div className="lumi-suggestions">
                <span className="eyebrow-mini">NOT SURE WHERE TO START?</span>
                <button
                  type="button"
                  onClick={() => sendLumiMessage('We have 4 people and cannot agree on a movie')}
                >
                  “We have 4 people and cannot agree.” <ArrowUpRight size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => sendLumiMessage('Give us a clever plot twist movie')}
                >
                  “Give us a clever plot twist.” <ArrowUpRight size={14} />
                </button>
              </div>
            </section>
          )}
        </div>

        <footer className="footer">
          <span>SCENESYNC © 2026</span>
          <span>
            MADE FOR THE LOVE OF MOVIE NIGHTS <span className="footer-star">✳</span>
          </span>
          <span>PROTOTYPE / 0.1</span>
        </footer>
      </main>

      {roomMovieCandidate && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeRoomMoviePreview()
          }}
        >
          <section
            className="movie-preview-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="room-movie-preview-title"
          >
            <button
              type="button"
              className="icon-button movie-preview-close"
              aria-label="Close movie details"
              onClick={closeRoomMoviePreview}
            >
              <X size={17} />
            </button>
            <div className="movie-preview-poster">
              {roomMovieCandidate.poster && !brokenPosters[roomMovieCandidate.id] ? (
                <img
                  src={roomMovieCandidate.poster}
                  alt={`${roomMovieCandidate.title} poster`}
                  onError={() => setBrokenPosters((prev) => ({
                    ...prev,
                    [roomMovieCandidate.id]: true,
                  }))}
                />
              ) : (
                <div
                  className="poster-fallback"
                  style={{
                    background: `linear-gradient(155deg, ${roomMovieCandidate.accent || '#2b2836'} 0%, #15151b 88%)`,
                  }}
                >
                  <Film size={22} />
                  <strong>{roomMovieCandidate.title}</strong>
                  <small>{roomMovieCandidate.year}</small>
                </div>
              )}
            </div>
            <div className="movie-preview-content">
              <span className="eyebrow-mini">CHECK THE PICK</span>
              <h2 id="room-movie-preview-title">{roomMovieCandidate.title}</h2>
              <p className="movie-preview-meta">
                {roomMovieCandidate.year} · {roomMovieCandidate.genre} · ★ {roomMovieCandidate.rating}
              </p>
              <p className="movie-preview-description">{roomMovieCandidate.description}</p>

              <div className="movie-preview-section">
                <h3>Cast</h3>
                {roomMoviePreviewLoading ? (
                  <p>Loading cast…</p>
                ) : roomMoviePreview?.cast.length ? (
                  <ul className="movie-preview-cast">
                    {roomMoviePreview.cast.map((person, index) => (
                      <li key={`${person.name}-${index}`}>
                        <b>{person.name}</b>
                        {person.character && <span>as {person.character}</span>}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>{roomMoviePreview?.castError || 'Cast information is not available.'}</p>
                )}
              </div>

              <div className="movie-preview-section">
                <h3>Where to watch · {regionLabel}</h3>
                {roomMoviePreviewLoading ? (
                  <p>Checking streaming services…</p>
                ) : roomMoviePreview?.providers.length ? (
                  <>
                    <ul className="movie-preview-providers">
                      {roomMoviePreview.providers.map((provider) => (
                        <li key={provider.category}>
                          <b>{provider.category}</b>
                          <span>{provider.names.join(', ')}</span>
                        </li>
                      ))}
                    </ul>
                    {roomMoviePreview.watchLink && (
                      <a
                        className="movie-preview-watch-link"
                        href={roomMoviePreview.watchLink}
                        target="_blank"
                        rel="noreferrer"
                      >
                        See all streaming options <ArrowUpRight size={13} />
                      </a>
                    )}
                  </>
                ) : (
                  <p>
                    {roomMoviePreview?.providersError ||
                      `No streaming listings found for ${regionLabel}.`}
                  </p>
                )}
              </div>

              <div className="movie-preview-actions">
                <button
                  type="button"
                  className="primary-button"
                  disabled={roomMoviePreviewLoading || Boolean(
                    watchRoom.room && watchRoom.room.owner_id !== user?.id,
                  )}
                  onClick={() => void addMovieToRoom()}
                >
                  <Users size={15} />
                  {previewingRoomCreation
                    ? 'Create room'
                    : watchRoom.room
                      ? 'Put on the table'
                      : 'Add to room'}
                </button>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={closeRoomMoviePreview}
                >
                  Cancel
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
      {authOpen && <AuthDialog onClose={() => setAuthOpen(false)} />}
      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <Check size={15} />
          {toast}
        </div>
      )}
    </div>
  )
}

export default App
