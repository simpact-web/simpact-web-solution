// ═══════════════════════════════════════════════════════════
// SIMPACT ERP — Client Supabase (singleton)
// Les clés sont dans .env (jamais committé sur GitHub)
// ═══════════════════════════════════════════════════════════
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  console.error(
    'SIMPACT: Variables Supabase manquantes. Copiez .env.example en .env et remplissez vos identifiants.'
  )
  // Throw a clear error during development instead of a cryptic crash later
  if (import.meta.env.DEV) {
    throw new Error(
      'SIMPACT: VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY sont requis. ' +
      'Copiez .env.example en .env et remplissez vos identifiants Supabase.'
    )
  }
}

export const supabase = createClient(supabaseUrl || '', supabaseKey || '', {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
})
