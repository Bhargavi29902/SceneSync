import { supabase } from './supabase'

export type SceneProfile = {
  display_name: string
  avatar_url: string | null
}

export async function loadProfile(userId: string): Promise<SceneProfile | null> {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('profiles')
    .select('display_name, avatar_url')
    .eq('id', userId)
    .maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) return null
  return {
    display_name: typeof data.display_name === 'string' ? data.display_name : '',
    avatar_url: typeof data.avatar_url === 'string' ? data.avatar_url : null,
  }
}

export async function updateProfile(userId: string, displayName: string): Promise<SceneProfile> {
  if (!supabase) throw new Error('Supabase is not configured.')
  const cleanName = displayName.trim()
  if (cleanName.length < 2 || cleanName.length > 64) {
    throw new Error('Display names must contain between 2 and 64 characters.')
  }
  const { data, error } = await supabase
    .from('profiles')
    .update({ display_name: cleanName })
    .eq('id', userId)
    .select('display_name, avatar_url')
    .single()
  if (error) throw new Error(error.message)
  return {
    display_name: typeof data.display_name === 'string' ? data.display_name : cleanName,
    avatar_url: typeof data.avatar_url === 'string' ? data.avatar_url : null,
  }
}
