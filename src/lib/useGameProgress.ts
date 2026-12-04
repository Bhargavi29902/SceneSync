import { useEffect, useRef, useState } from 'react'
import {
  initialGameProgress,
  loadGameProgress,
  saveGameResult,
  type GameProgress,
} from './gameProgress'
import { supabase } from './supabase'

const LOCAL_KEY = 'scenesync-game-progress-v1'

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
}

function loadLocalProgress(): GameProgress {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(LOCAL_KEY) ?? 'null')
    if (
      isRecord(parsed) &&
      isNonNegativeInteger(parsed.xp) &&
      isNonNegativeInteger(parsed.gamesPlayed) &&
      isNonNegativeInteger(parsed.correctAnswers)
    ) {
      return {
        xp: parsed.xp,
        gamesPlayed: parsed.gamesPlayed,
        correctAnswers: parsed.correctAnswers,
      }
    }
  } catch {
    return initialGameProgress
  }
  return initialGameProgress
}

export function useGameProgress(userId: string | null, authLoading: boolean) {
  const [progress, setProgress] = useState<GameProgress>(initialGameProgress)
  const [ready, setReady] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const activeUserId = useRef(userId)
  activeUserId.current = userId

  useEffect(() => {
    if (authLoading) return
    let active = true
    setError('')
    setReady(false)
    setLoading(true)

    if (!userId || !supabase) {
      setProgress(loadLocalProgress())
      setReady(true)
      setLoading(false)
      return () => { active = false }
    }

    void loadGameProgress(userId)
      .then((loadedProgress) => {
        if (!active) return
        setProgress(loadedProgress)
        setReady(true)
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'Could not load game progress.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [userId, authLoading, attempt])

  const recordResult = async (correctAnswers: number, questionCount: number) => {
    setError('')
    if (authLoading || !ready) {
      setError('Game progress is not ready yet. Please try again.')
      return false
    }

    if (userId && supabase) {
      try {
        const savedProgress = await saveGameResult(correctAnswers, questionCount)
        if (activeUserId.current !== userId) return false
        setProgress(savedProgress)
        return true
      } catch (saveError: unknown) {
        setError(saveError instanceof Error ? saveError.message : 'Could not save your game result.')
        return false
      }
    }

    const nextProgress: GameProgress = {
      xp: progress.xp + correctAnswers * 30,
      gamesPlayed: progress.gamesPlayed + 1,
      correctAnswers: progress.correctAnswers + correctAnswers,
    }
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(nextProgress))
      setProgress(nextProgress)
      return true
    } catch (saveError: unknown) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save local game progress.')
      return false
    }
  }

  return {
    progress,
    ready,
    loading,
    error,
    recordResult,
    retry: () => setAttempt((value) => value + 1),
  }
}
