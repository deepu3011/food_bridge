import { useState } from 'react'
import { supabase } from '../lib/supabase'
import MapPicker from '../components/MapPicker'
import { btnPrimary, ErrorNote, input, label as labelCls, Spinner } from '../components/ui'

const ROLES = [
  { id: 'donor', title: 'I have surplus food', hint: 'Restaurant, hostel or canteen' },
  { id: 'ngo', title: 'We collect food', hint: 'NGO or community kitchen' },
]

export default function AuthPage() {
  const [mode, setMode] = useState('signin')
  const [role, setRole] = useState('donor')
  const [form, setForm] = useState({ full_name: '', org_name: '', phone: '', email: '', password: '' })
  const [loc, setLoc] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  async function submit(e) {
    e.preventDefault()
    setError(null); setNotice(null)
    if (mode === 'signup' && !loc) { setError('Drop a pin for your location. Matching uses it to find nearby donations.'); return }
    setBusy(true)
    if (mode === 'signin') {
      const { error } = await supabase.auth.signInWithPassword({ email: form.email, password: form.password })
      if (error) setError(error.message)
    } else {
      const { data, error } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          data: {
            role, full_name: form.full_name, org_name: form.org_name, phone: form.phone,
            address: '', lat: loc.lat, lng: loc.lng,
          },
        },
      })
      if (error) setError(error.message)
      else if (!data.session) setNotice('Account created. Confirm your email, then sign in.')
    }
    setBusy(false)
  }

  return (
    <main className="mx-auto grid min-h-screen max-w-5xl gap-10 px-4 py-10 md:grid-cols-[1fr_1.1fr] md:items-center">
      <section>
        <h1 className="text-4xl font-bold leading-tight md:text-5xl">Food Bridge</h1>
        <p className="mt-4 max-w-md text-lg text-forest/80">
          Restaurants and hostels post surplus food. NGOs within 11 km claim it and collect it before it expires.
        </p>
        <ul className="mt-6 space-y-2 text-forest/80">
          <li>Donors post food in under a minute.</li>
          <li>NGOs see only what is close enough to collect.</li>
          <li>A pickup code confirms every handover.</li>
        </ul>
      </section>

      <section className="rounded-lg border border-forest/15 p-5 md:p-7">
        <div className="mb-5 grid grid-cols-2 gap-1 rounded-md bg-mint p-1" role="tablist">
          {[['signin', 'Sign in'], ['signup', 'Create account']].map(([id, text]) => (
            <button key={id} role="tab" aria-selected={mode === id} onClick={() => { setMode(id); setError(null); setNotice(null) }}
              className={`rounded px-3 py-2 text-sm font-semibold ${mode === id ? 'bg-white text-forest' : 'text-forest/60 hover:text-forest'}`}>
              {text}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-4">
          {mode === 'signup' && (
            <>
              <fieldset>
                <legend className={labelCls}>I am a</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {ROLES.map((r) => (
                    <label key={r.id} className={`cursor-pointer rounded-md border p-3 ${role === r.id ? 'border-leaf bg-mint' : 'border-forest/20'}`}>
                      <input type="radio" name="role" value={r.id} checked={role === r.id} onChange={() => setRole(r.id)} className="sr-only" />
                      <span className="block font-semibold">{r.title}</span>
                      <span className="text-xs text-forest/65">{r.hint}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div>
                <label className={labelCls} htmlFor="full_name">Your name</label>
                <input id="full_name" required className={input} value={form.full_name} onChange={set('full_name')} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelCls} htmlFor="org_name">{role === 'donor' ? 'Restaurant or hostel name' : 'Organisation name'}</label>
                  <input id="org_name" required className={input} value={form.org_name} onChange={set('org_name')} />
                </div>
                <div>
                  <label className={labelCls} htmlFor="phone">Phone</label>
                  <input id="phone" required minLength={7} maxLength={20} inputMode="tel" className={input} value={form.phone} onChange={set('phone')} />
                </div>
              </div>
            </>
          )}
          <div>
            <label className={labelCls} htmlFor="email">Email</label>
            <input id="email" type="email" required autoComplete="email" className={input} value={form.email} onChange={set('email')} />
          </div>
          <div>
            <label className={labelCls} htmlFor="password">Password</label>
            <input id="password" type="password" required minLength={6} autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} className={input} value={form.password} onChange={set('password')} />
          </div>
          {mode === 'signup' && (
            <div>
              <span className={labelCls}>{role === 'donor' ? 'Where is your kitchen?' : 'Where do you operate from?'}</span>
              <MapPicker value={loc} onChange={setLoc} />
            </div>
          )}
          {error && <ErrorNote>{error}</ErrorNote>}
          {notice && <p role="status" className="rounded-md bg-mint px-4 py-3 text-sm text-leaf">{notice}</p>}
          <button type="submit" disabled={busy} className={`${btnPrimary} w-full`}>
            {busy && <Spinner className="h-4 w-4" />}
            {mode === 'signin' ? 'Sign in' : 'Create account'}
          </button>
        </form>
      </section>
    </main>
  )
}
