// ═══════════════════════════════════════════════════════════
// SIMPACT ERP — Contexte d'authentification (Supabase Auth)
// Remplace l'ancien système avec mots de passe en clair
// ═══════════════════════════════════════════════════════════
import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { ROLES } from '@/constants'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  // Charge le profil utilisateur depuis la table `utilisateurs`
  async function loadProfile(userId) {
    try {
      const { data, error } = await supabase
        .from('utilisateurs')
        .select('*')
        .eq('auth_id', userId)
        .single()

      if (error) {
        console.error('Erreur chargement profil:', error.message)
        return null
      }
      return data
    } catch (err) {
      console.error('Erreur profil:', err)
      return null
    }
  }

  useEffect(() => {
    let initialised = false

    // Écoute les changements d'authentification en premier pour éviter la race
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, s) => {
        setSession(s)
        if (s?.user) {
          const p = await loadProfile(s.user.id)
          setProfile(p)
        } else {
          setProfile(null)
        }
        // Marque le chargement terminé à la première notification (qui inclut
        // l'état initial de la session) pour éviter un double appel avec getSession.
        if (!initialised) {
          initialised = true
          setLoading(false)
        }
      }
    )

    // Fallback : si onAuthStateChange ne se déclenche pas (rare), on force
    // le chargement via getSession après 3 secondes.
    const fallbackTimer = setTimeout(() => {
      if (!initialised) {
        supabase.auth.getSession().then(async ({ data: { session: s } }) => {
          if (!initialised) {
            initialised = true
            setSession(s)
            if (s?.user) {
              const p = await loadProfile(s.user.id)
              setProfile(p)
            }
            setLoading(false)
          }
        })
      }
    }, 3000)

    return () => {
      subscription.unsubscribe()
      clearTimeout(fallbackTimer)
    }
  }, [])

  /** Connexion par email + mot de passe (Supabase Auth, bcrypt automatique) */
  async function login(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    if (error) throw error
    return data
  }

  /** Déconnexion sécurisée */
  async function logout() {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
    setSession(null)
    setProfile(null)
  }

  /** Crée un nouvel utilisateur (admin seulement) */
  async function createUser(email, password, profileData) {
    // Validate password length upfront
    if (!password || password.length < 8) {
      throw new Error('Le mot de passe doit contenir au moins 8 caractères.')
    }

    // 1. Créer le compte Supabase Auth
    // Note: signUp with the anon key signs in the new user locally.
    // Use Supabase Admin API (Edge Function) for production to avoid this.
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        // Do NOT auto-confirm — require email verification
        emailRedirectTo: `${window.location.origin}/login`,
      },
    })
    if (authError) throw authError
    if (!authData.user) throw new Error("La création du compte Auth a échoué (aucun utilisateur retourné).")

    // 2. Créer le profil dans la table utilisateurs
    const { error: profileError } = await supabase
      .from('utilisateurs')
      .insert({
        auth_id: authData.user.id,
        username: profileData.username,
        name: profileData.name,
        role: profileData.role,
        email: email,
        avatar: profileData.avatar || '👤',
        permissions: profileData.permissions || {},
        client_id: profileData.clientId || null,
      })
    if (profileError) {
      // Profile creation failed — log the orphan auth user for manual cleanup
      console.error('[createUser] Profile insert failed. Orphan auth_id:', authData.user.id, profileError)
      throw profileError
    }

    return authData
  }

  // Raccourcis utiles
  const user = profile
  const role = profile?.role
  const isAdmin = role === ROLES.SUPERADMIN
  const isTeam = role === ROLES.TEAM || isAdmin
  const isClient = role === ROLES.CLIENT
  const isAuthenticated = !!session && !!profile
  const clientId = profile?.client_id

  const value = {
    session,
    user,
    profile,
    role,
    isAdmin,
    isTeam,
    isClient,
    isAuthenticated,
    clientId,
    loading,
    login,
    logout,
    createUser,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

/**
 * Hook pour accéder au contexte d'authentification
 * Usage: const { user, login, logout, isAdmin } = useAuth()
 */
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth() doit être utilisé dans un <AuthProvider>')
  }
  return ctx
}
