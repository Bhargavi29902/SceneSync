import type { RealtimeChannel } from '@supabase/supabase-js'
import type { Movie } from '../data'
import { supabase } from './supabase'

export type WatchRoom = {
  id: string
  code: string
  name: string
  owner_id: string
  is_private: boolean
  current_movie: Movie | null
}

export type WatchRoomMessage = {
  id: number
  room_id: string
  user_id: string
  sender_name: string
  body: string
  created_at: string
}

export type WatchRoomMember = {
  user_id: string
  role: 'owner' | 'member'
  display_name: string
}

export type WatchRoomVote = {
  room_id: string
  user_id: string
  movie_id: number
  vote: -1 | 1
}

function requireSupabase() {
  if (!supabase) throw new Error('Supabase is not configured.')
  return supabase
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isMovie(value: unknown): value is Movie {
  if (!isRecord(value)) return false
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
  if (
    typeof value.id !== 'number' ||
    !Number.isSafeInteger(value.id) ||
    !requiredStrings.every((key) => typeof value[key] === 'string')
  ) return false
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

function parseRoom(data: unknown): WatchRoom {
  if (
    !isRecord(data) ||
    typeof data.id !== 'string' ||
    typeof data.code !== 'string' ||
    typeof data.name !== 'string' ||
    typeof data.owner_id !== 'string' ||
    typeof data.is_private !== 'boolean'
  ) {
    throw new Error('Supabase returned an invalid room.')
  }
  const currentMovie = data.current_movie
  if (currentMovie !== null && !isMovie(currentMovie)) {
    throw new Error('Supabase returned an invalid selected movie.')
  }
  return {
    id: data.id,
    code: data.code,
    name: data.name,
    owner_id: data.owner_id,
    is_private: data.is_private,
    current_movie: currentMovie,
  }
}

function parseMessage(data: unknown): WatchRoomMessage {
  if (
    !isRecord(data) ||
    typeof data.id !== 'number' ||
    typeof data.room_id !== 'string' ||
    typeof data.user_id !== 'string' ||
    typeof data.sender_name !== 'string' ||
    typeof data.body !== 'string' ||
    typeof data.created_at !== 'string'
  ) {
    throw new Error('Supabase returned an invalid room message.')
  }
  return {
    id: data.id,
    room_id: data.room_id,
    user_id: data.user_id,
    sender_name: data.sender_name,
    body: data.body,
    created_at: data.created_at,
  }
}

export async function createWatchRoom(
  name: string,
  isPrivate: boolean,
  movie: Movie,
): Promise<WatchRoom> {
  const { data, error } = await requireSupabase().rpc('create_watch_room', {
    p_name: name,
    p_is_private: isPrivate,
    p_current_movie: movie,
  })
  if (error) throw new Error(error.message)
  return parseRoom(data)
}

export async function joinWatchRoom(code: string): Promise<WatchRoom> {
  const { data, error } = await requireSupabase().rpc('join_watch_room', { p_code: code })
  if (error) throw new Error(error.message)
  return parseRoom(data)
}

export async function setRoomMovie(roomId: string, movie: Movie): Promise<WatchRoom> {
  const { data, error } = await requireSupabase().rpc('set_watch_room_movie', {
    p_room_id: roomId,
    p_movie: movie,
  })
  if (error) throw new Error(error.message)
  return parseRoom(data)
}

export async function loadRoomMessages(roomId: string): Promise<WatchRoomMessage[]> {
  const { data, error } = await requireSupabase()
    .from('watch_room_messages')
    .select('id, room_id, user_id, sender_name, body, created_at')
    .eq('room_id', roomId)
    .order('created_at', { ascending: true })
    .limit(100)
  if (error) throw new Error(error.message)
  return (data ?? []).map(parseMessage)
}

export async function sendRoomMessage(
  roomId: string,
  body: string,
): Promise<WatchRoomMessage> {
  const { data, error } = await requireSupabase().rpc('send_watch_room_message', {
    p_room_id: roomId,
    p_body: body,
  })
  if (error) throw new Error(error.message)
  return parseMessage(data)
}

export async function loadRoomMembers(roomId: string): Promise<WatchRoomMember[]> {
  const { data, error } = await requireSupabase()
    .from('watch_room_members')
    .select('user_id, role, joined_at')
    .eq('room_id', roomId)
    .order('joined_at', { ascending: true })
  if (error) throw new Error(error.message)
  return (data ?? []).flatMap((member) => {
    if (
      typeof member.user_id !== 'string' ||
      (member.role !== 'owner' && member.role !== 'member')
    ) return []
    return [{
      user_id: member.user_id,
      role: member.role,
      display_name: member.role === 'owner' ? 'Host' : 'Member',
    }]
  })
}

export async function loadRoomVotes(roomId: string): Promise<WatchRoomVote[]> {
  const { data, error } = await requireSupabase()
    .from('watch_room_votes')
    .select('room_id, user_id, movie_id, vote')
    .eq('room_id', roomId)
  if (error) throw new Error(error.message)
  return (data ?? []).flatMap((vote) => {
    if (
      typeof vote.room_id !== 'string' ||
      typeof vote.user_id !== 'string' ||
      typeof vote.movie_id !== 'number' ||
      (vote.vote !== -1 && vote.vote !== 1)
    ) return []
    return [{
      room_id: vote.room_id,
      user_id: vote.user_id,
      movie_id: vote.movie_id,
      vote: vote.vote,
    }]
  })
}

export async function castRoomVote(
  roomId: string,
  movieId: number,
  vote: -1 | 1,
): Promise<void> {
  const { data: sessionData, error: sessionError } = await requireSupabase().auth.getSession()
  if (sessionError) throw new Error(sessionError.message)
  const userId = sessionData.session?.user.id
  if (!userId) throw new Error('Sign in before voting in a room.')

  const { error } = await requireSupabase()
    .from('watch_room_votes')
    .upsert(
      { room_id: roomId, user_id: userId, movie_id: movieId, vote },
      { onConflict: 'room_id,user_id,movie_id' },
    )
  if (error) throw new Error(error.message)
}

export function subscribeToRoom(
  roomId: string,
  userId: string,
  displayName: string,
  onMessage: (message: WatchRoomMessage) => void,
  onVotesChanged: () => void,
  onMembersChanged: () => void,
  onPresenceChanged: (members: WatchRoomMember[]) => void,
  onStatusChanged: (status: string, error?: Error) => void,
): RealtimeChannel {
  const channel = requireSupabase()
    .channel(`watch-room:${roomId}`, {
      config: { private: true, presence: { key: userId } },
    })
    .on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'watch_room_messages',
      filter: `room_id=eq.${roomId}`,
    }, (payload) => {
      try {
        onMessage(parseMessage(payload.new))
      } catch {
        onStatusChanged('CHANNEL_ERROR', new Error('A room message could not be read.'))
      }
    })
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'watch_room_votes',
      filter: `room_id=eq.${roomId}`,
    }, onVotesChanged)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'watch_room_members',
      filter: `room_id=eq.${roomId}`,
    }, onMembersChanged)
    .on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState<{ user_id: string; display_name: string }>()
      const uniqueMembers = new Map<string, WatchRoomMember>()
      for (const [presenceKey, presences] of Object.entries(state)) {
        for (const presence of presences) {
          if (presenceKey) {
            uniqueMembers.set(presenceKey, {
              user_id: presenceKey,
              role: 'member',
              display_name: typeof presence.display_name === 'string' && presence.display_name.trim()
                ? presence.display_name
                : 'Room member',
            })
            break
          }
        }
      }
      onPresenceChanged([...uniqueMembers.values()])
    })

  channel.subscribe((status, error) => {
    onStatusChanged(status, error)
    if (status === 'SUBSCRIBED') {
      void channel.track({ user_id: userId, display_name: displayName }).catch((trackError: unknown) => {
        onStatusChanged(
          'CHANNEL_ERROR',
          trackError instanceof Error ? trackError : new Error('Could not publish room presence.'),
        )
      })
    }
  })
  return channel
}

export async function leaveRoomChannel(channel: RealtimeChannel): Promise<void> {
  const status = await requireSupabase().removeChannel(channel)
  if (status === 'error' || status === 'timed out') {
    throw new Error('Could not leave the realtime room channel.')
  }
}
