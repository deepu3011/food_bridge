import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'

const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined) // undefined = still checking
  const [profile, setProfile] = useState(null)
  const [profileError, setProfileError] = useState(null)
  const [profileLoading, setProfileLoading] = useState(false)

  useEffect(() => {
    if (!supabase) { setSession(null); return }
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const uid = session?.user?.id
  useEffect(() => {
    if (!uid) { setProfile(null); setProfileError(null); return }
    let cancelled = false
    setProfileLoading(true)
    supabase.from('profiles').select('*').eq('id', uid).single().then(({ data, error }) => {
      if (cancelled) return
      setProfile(data ?? null)
      setProfileError(error ? error.message : null)
      setProfileLoading(false)
    })
    return () => { cancelled = true }
  }, [uid])

  const value = useMemo(() => ({
    session, profile, profileError,
    loading: session === undefined || profileLoading,
    signOut: () => supabase.auth.signOut(),
  }), [session, profile, profileError, profileLoading])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
