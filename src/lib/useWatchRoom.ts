import { useCallback, useEffect, useState } from 'react'
import type { Movie } from '../data'
import {
  castRoomVote,
  createWatchRoom,
  joinWatchRoom,
  leaveRoomChannel,
  loadRoomMembers,
  loadRoomMessages,
  loadRoomVotes,
  sendRoomMessage,
  setRoomMovie,
  subscribeToRoom,
  type WatchRoom,
  type WatchRoomMember,
  type WatchRoomMessage,
  type WatchRoomVote,
} from './watchRooms'
import { supabase } from './supabase'

export function useWatchRoom(userId: string | null, displayName: string) {
  const [room, setRoom] = useState<WatchRoom | null>(null)
  const [messages, setMessages] = useState<WatchRoomMessage[]>([])
  const [votes, setVotes] = useState<WatchRoomVote[]>([])
  const [members, setMembers] = useState<WatchRoomMember[]>([])
  const [presence, setPresence] = useState<WatchRoomMember[]>([])
  const [connected, setConnected] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const runAction = useCallback(async <T,>(action: () => Promise<T>): Promise<T | null> => {
    setError('')
    try {
      return await action()
    } catch (actionError: unknown) {
      setError(actionError instanceof Error ? actionError.message : 'The room request failed.')
      return null
    }
  }, [])

  const create = useCallback(async (name: string, isPrivate: boolean, movie: Movie) => {
    setLoading(true)
    try {
      const created = await runAction(async () => {
        return createWatchRoom(name, isPrivate, movie)
      })
      if (!created) return false
      setRoom(created)
      return true
    } finally {
      setLoading(false)
    }
  }, [runAction])

  const join = useCallback(async (code: string) => {
    setLoading(true)
    try {
      const joined = await runAction(() => joinWatchRoom(code))
      if (!joined) return false
      setRoom(joined)
      return true
    } finally {
      setLoading(false)
    }
  }, [runAction])

  const selectMovie = useCallback(async (movie: Movie) => {
    if (!room) return false
    const updated = await runAction(() => setRoomMovie(room.id, movie))
    if (!updated) return false
    setRoom(updated)
    return true
  }, [room, runAction])

  const send = useCallback(async (body: string) => {
    if (!room) return false
    const sent = await runAction(() => sendRoomMessage(room.id, body))
    if (!sent) return false
    setMessages((current) => current.some((message) => message.id === sent.id)
      ? current
      : [...current, sent])
    return true
  }, [room, runAction])

  const vote = useCallback(async (movieId: number, value: -1 | 1) => {
    if (!room || !userId) return false
    const nextVotes = await runAction(async () => {
      await castRoomVote(room.id, movieId, value)
      return loadRoomVotes(room.id)
    })
    if (!nextVotes) return false
    setVotes(nextVotes)
    return true
  }, [room, userId, runAction])

  useEffect(() => {
    if (!room || !userId || !supabase) {
      setConnected(false)
      return
    }

    let active = true
    setConnected(false)
    setMessages([])
    setVotes([])
    setMembers([])
    setPresence([])
    const refreshRoomData = async () => {
      try {
        const [nextMessages, nextVotes, nextMembers] = await Promise.all([
          loadRoomMessages(room.id),
          loadRoomVotes(room.id),
          loadRoomMembers(room.id),
        ])
        if (!active) return
        setMessages((current) => {
          const byId = new Map(nextMessages.map((message) => [message.id, message]))
          for (const message of current) byId.set(message.id, message)
          return [...byId.values()].sort((first, second) =>
            first.created_at.localeCompare(second.created_at),
          )
        })
        setVotes(nextVotes)
        setMembers(nextMembers)
      } catch (loadError: unknown) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'Could not load room activity.')
        }
      }
    }

    void refreshRoomData()
    const channel = subscribeToRoom(
      room.id,
      userId,
      displayName,
      (message) => setMessages((current) =>
        current.some((existing) => existing.id === message.id)
          ? current
          : [...current, message],
      ),
      () => {
        void loadRoomVotes(room.id)
          .then((nextVotes) => { if (active) setVotes(nextVotes) })
          .catch((loadError: unknown) => {
            if (active) setError(loadError instanceof Error ? loadError.message : 'Could not refresh room votes.')
          })
      },
      () => {
        void loadRoomMembers(room.id)
          .then((nextMembers) => { if (active) setMembers(nextMembers) })
          .catch((loadError: unknown) => {
            if (active) setError(loadError instanceof Error ? loadError.message : 'Could not refresh room members.')
          })
      },
      setPresence,
      (status, channelError) => {
        if (!active) return
        setConnected(status === 'SUBSCRIBED')
        if (status === 'SUBSCRIBED') setError('')
        else if (channelError) setError(channelError.message)
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setError(`Realtime connection ${status.toLowerCase().replace('_', ' ')}.`)
        }
      },
    )
    return () => {
      active = false
      void leaveRoomChannel(channel).catch((leaveError: unknown) => {
        console.error('Watch room channel cleanup failed:', leaveError)
      })
    }
  }, [room?.id, userId, displayName])

  const close = useCallback(() => {
    setRoom(null)
    setMessages([])
    setVotes([])
    setMembers([])
    setPresence([])
    setConnected(false)
    setError('')
  }, [])

  useEffect(() => {
    if (!userId && room) close()
  }, [userId, room, close])

  return {
    room,
    messages,
    votes,
    members,
    presence,
    connected,
    loading,
    error,
    create,
    join,
    selectMovie,
    send,
    vote,
    close,
    clearError: () => setError(''),
  }
}
