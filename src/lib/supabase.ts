import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  supabaseUrl.startsWith('https://') &&
  !supabaseUrl.includes('placeholder'),
)
export const supabaseConfigurationMessage = 'Supabase is not configured. Copy .env.example to .env, add your project URL and anon key, then restart the Vite server.'
export const supabase = createClient(
  supabaseUrl || 'https://invalid.local',
  supabaseAnonKey || 'missing-anon-key',
)
