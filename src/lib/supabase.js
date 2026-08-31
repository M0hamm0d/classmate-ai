import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

/**
 * Check if Supabase is configured with real credentials.
 * Returns false if env vars are missing or still placeholder values.
 */
export function isSupabaseConfigured() {
  if (!supabaseUrl || !supabaseAnonKey) return false
  // Check for placeholder values
  if (
    supabaseUrl.includes('your-project') ||
    supabaseUrl.includes('your-project-id') ||
    supabaseAnonKey === 'your-anon-key-here' ||
    supabaseAnonKey.length < 20
  ) {
    return false
  }
  return true
}

if (!isSupabaseConfigured()) {
  console.warn(
    '⚠️ Supabase is not configured. Update VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file with real credentials from https://supabase.com/dashboard → Project Settings → API',
  )
}

export const supabase = createClient(supabaseUrl ?? '', supabaseAnonKey ?? '')
