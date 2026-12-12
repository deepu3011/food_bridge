import { useAuth } from './context/AuthContext'
import { configError } from './lib/supabase'
import AuthPage from './pages/AuthPage'
import DonorDashboard from './pages/DonorDashboard'
import NgoDashboard from './pages/NgoDashboard'
import { btnQuiet, ErrorNote, Loading } from './components/ui'

export default function App() {
  const { session, profile, profileError, loading, signOut } = useAuth()

  if (configError) return <main className="mx-auto max-w-xl p-8"><ErrorNote>{configError}</ErrorNote></main>
  if (loading) return <Loading text="Checking your session…" />
  if (!session) return <AuthPage />

  if (!profile) {
    return (
      <main className="mx-auto max-w-xl space-y-4 p-8">
        <ErrorNote>
          We could not load your profile{profileError ? `: ${profileError}` : '.'} Sign out and create the account again.
        </ErrorNote>
        <button onClick={signOut} className={btnQuiet}>Sign out</button>
      </main>
    )
  }

  const isDonor = profile.role === 'donor'
  return (
    <div className="min-h-screen">
      <header className="border-b border-forest/15">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-baseline gap-3">
            <span className="font-display text-xl font-bold text-leaf">Food-Bridge</span>
            <span className="hidden text-sm text-forest/60 sm:inline">{isDonor ? 'Donor' : 'NGO'} · {profile.org_name || profile.full_name}</span>
          </div>
          <button onClick={signOut} className={btnQuiet}>Sign out</button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        {isDonor ? <DonorDashboard /> : <NgoDashboard />}
      </main>
    </div>
  )
}
