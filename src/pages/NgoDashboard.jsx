import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { fmtDateTime } from '../lib/format'
import DonationsMap from '../components/DonationsMap'
import {
  btnPrimary, btnQuiet, Countdown, EmptyState, ErrorNote, input, Loading, Spinner, StatusStepper,
} from '../components/ui'

const RADII = [5, 8, 11]

function NearbyTab({ profile, onClaimed }) {
  const [radius, setRadius] = useState(5)
  const [state, setState] = useState({ status: 'loading', rows: [], error: null })
  const [selected, setSelected] = useState(null)
  const [claiming, setClaiming] = useState(null)
  const [claimError, setClaimError] = useState(null)

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setState((s) => ({ ...s, status: 'loading' }))
    const { data, error } = await supabase.rpc('nearby_donations', { p_radius_km: radius })
    if (error) { if (!silent) setState({ status: 'error', rows: [], error: error.message }); return }
    setState({ status: 'ready', rows: data, error: null })
  }, [radius])

  useEffect(() => {
    load()
    const t = setInterval(() => load({ silent: true }), 10000)
    return () => clearInterval(t)
  }, [load])

  async function claim(id) {
    setClaimError(null)
    setClaiming(id)
    const { error } = await supabase.rpc('claim_donation', { p_donation_id: id })
    setClaiming(null)
    if (error) {
      setClaimError(error.message)
      load({ silent: true })
      return
    }
    onClaimed()
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-semibold">Search within</span>
        <div className="inline-flex rounded-md border border-forest/20 p-0.5" role="group" aria-label="Search radius">
          {RADII.map((r) => (
            <button key={r} onClick={() => setRadius(r)} aria-pressed={radius === r}
              className={`rounded px-3 py-1.5 text-sm font-semibold ${radius === r ? 'bg-leaf text-white' : 'text-forest hover:bg-mint'}`}>
              {r} km
            </button>
          ))}
        </div>
      </div>

      {claimError && <ErrorNote>{claimError}</ErrorNote>}

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <div className="lg:sticky lg:top-4 lg:self-start">
          <DonationsMap
            center={{ lat: profile.lat, lng: profile.lng }} radiusKm={radius}
            donations={state.rows} selectedId={selected} onSelect={setSelected}
          />
        </div>

        <div>
          {state.status === 'loading' && <Loading text="Finding food near you…" />}
          {state.status === 'error' && <ErrorNote onRetry={() => load()}>Could not load donations: {state.error}</ErrorNote>}
          {state.status === 'ready' && state.rows.length === 0 && (
            <EmptyState
              title={`No donations within ${radius} km`}
              action={radius < 11 && (
                <button className={btnQuiet} onClick={() => setRadius(radius === 5 ? 8 : 11)}>
                  Search within {radius === 5 ? 8 : 11} km
                </button>
              )}
            >
              {radius < 11 ? 'Widen the radius to see more.' : 'This list refreshes every few seconds. New posts appear here.'}
            </EmptyState>
          )}
          {state.status === 'ready' && state.rows.length > 0 && (
            <ul className="space-y-3">
              {state.rows.map((d) => (
                <li key={d.id} onClick={() => setSelected(d.id)}
                  className={`rounded-lg border p-4 ${selected === d.id ? 'border-leaf bg-mint/60' : 'border-forest/15'}`}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-bold">{d.food_type}</h3>
                      <p className="text-sm text-forest/75">{d.donor_name} · {Number(d.distance_km)} km away</p>
                    </div>
                    <Countdown expiry={d.expiry_at} />
                  </div>
                  <p className="mt-2 text-sm">
                    <strong>{d.quantity} {d.unit}</strong>
                    {d.pickup_address ? ` · ${d.pickup_address}` : ''}
                  </p>
                  {d.description && <p className="mt-1 text-sm text-forest/70">{d.description}</p>}
                  <button onClick={(e) => { e.stopPropagation(); claim(d.id) }} disabled={claiming !== null} className={`${btnPrimary} mt-3`}>
                    {claiming === d.id && <Spinner className="h-4 w-4" />}Claim this pickup
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}

function PickupCard({ p, onChanged }) {
  const { claim, donation: d, donor } = p
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const attemptsLeft = 5 - claim.otp_attempts

  async function verify(e) {
    e.preventDefault()
    setMsg(null)
    setBusy(true)
    const { data: ok, error } = await supabase.rpc('verify_pickup_otp', { p_claim_id: claim.id, p_otp: code })
    setBusy(false)
    if (error) { setMsg(error.message); return }
    if (!ok) setMsg(`That code does not match. Check it with the donor. ${Math.max(attemptsLeft - 1, 0)} attempts left.`)
    setCode('')
    onChanged()
  }

  async function deliver() {
    setMsg(null)
    setBusy(true)
    const { error } = await supabase.rpc('mark_delivered', { p_claim_id: claim.id })
    setBusy(false)
    if (error) { setMsg(error.message); return }
    onChanged()
  }

  return (
    <li className="rounded-lg border border-forest/15 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-lg font-bold">{d.food_type}</h3>
          <p className="text-sm text-forest/75">{d.quantity} {d.unit} · from {donor?.org_name || donor?.full_name || 'a donor'}</p>
        </div>
      </div>
      <div className="mt-4 max-w-xl"><StatusStepper status={d.status} /></div>

      {d.status === 'CLAIMED' && (
        <div className="mt-4 space-y-3 rounded-md bg-mint p-4">
          <p className="text-sm">
            Collect from <strong>{d.pickup_address || 'the pinned location'}</strong>
            {donor?.phone ? <> · call <strong>{donor.phone}</strong></> : null}.
            {' '}Ask the donor for their 6-digit pickup code.
          </p>
          {attemptsLeft > 0 ? (
            <form onSubmit={verify} className="flex flex-wrap items-end gap-2">
              <div>
                <label htmlFor={`otp-${claim.id}`} className="mb-1 block text-sm font-semibold">Pickup code</label>
                <input id={`otp-${claim.id}`} className={`${input} w-40 text-center font-display text-xl tracking-[0.3em]`}
                  inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
              </div>
              <button type="submit" disabled={busy || code.length !== 6} className={btnPrimary}>
                {busy && <Spinner className="h-4 w-4" />}Verify pickup
              </button>
            </form>
          ) : (
            <ErrorNote>Too many incorrect codes. Ask the donor to read the code again and contact the organiser.</ErrorNote>
          )}
        </div>
      )}

      {d.status === 'IN_TRANSIT' && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md bg-mint p-4">
          <p className="text-sm">Pickup verified {claim.otp_verified_at ? fmtDateTime(claim.otp_verified_at) : ''}. Confirm once the food reaches the people you serve.</p>
          <button onClick={deliver} disabled={busy} className={btnPrimary}>{busy && <Spinner className="h-4 w-4" />}Mark delivered</button>
        </div>
      )}

      {d.status === 'DELIVERED' && (
        <p className="mt-4 text-sm font-semibold text-leaf">Delivered {claim.delivered_at ? fmtDateTime(claim.delivered_at) : ''}.</p>
      )}
      {msg && <div className="mt-3"><ErrorNote>{msg}</ErrorNote></div>}
    </li>
  )
}

function PickupsTab({ refreshKey, onGoNearby }) {
  const [state, setState] = useState({ status: 'loading', items: [], error: null })
  const [bump, setBump] = useState(0)

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setState((s) => ({ ...s, status: 'loading' }))
    const fail = (m) => { if (!silent) setState({ status: 'error', items: [], error: m }) }
    const { data: claims, error } = await supabase
      .from('claims').select('id,donation_id,ngo_id,donor_id,otp_attempts,otp_verified_at,delivered_at,created_at')
      .order('created_at', { ascending: false })
    if (error) return fail(error.message)
    const { data: donations, error: dError } = await supabase.from('donations').select('*')
    if (dError) return fail(dError.message)
    const donorIds = [...new Set(claims.map((c) => c.donor_id))]
    let donors = {}
    if (donorIds.length) {
      const { data: rows, error: pError } = await supabase.from('profiles').select('id,full_name,org_name,phone').in('id', donorIds)
      if (pError) return fail(pError.message)
      donors = Object.fromEntries(rows.map((p) => [p.id, p]))
    }
    const byId = Object.fromEntries(donations.map((d) => [d.id, d]))
    setState({
      status: 'ready', error: null,
      items: claims.filter((c) => byId[c.donation_id]).map((c) => ({ claim: c, donation: byId[c.donation_id], donor: donors[c.donor_id] })),
    })
  }, [])

  useEffect(() => { load() }, [load, refreshKey, bump])
  useEffect(() => {
    const t = setInterval(() => load({ silent: true }), 10000)
    return () => clearInterval(t)
  }, [load])

  if (state.status === 'loading') return <Loading text="Loading your pickups…" />
  if (state.status === 'error') return <ErrorNote onRetry={() => load()}>Could not load pickups: {state.error}</ErrorNote>
  if (state.items.length === 0) {
    return (
      <EmptyState title="No pickups yet" action={<button onClick={onGoNearby} className={btnPrimary}>Find food nearby</button>}>
        Claim a donation and it will appear here with the donor's details and your pickup steps.
      </EmptyState>
    )
  }
  return <ul className="space-y-4">{state.items.map((p) => <PickupCard key={p.claim.id} p={p} onChanged={() => setBump((b) => b + 1)} />)}</ul>
}

export default function NgoDashboard() {
  const { profile } = useAuth()
  const [tab, setTab] = useState('nearby')
  const [refreshKey, setRefreshKey] = useState(0)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-3xl font-bold">{tab === 'nearby' ? 'Food near you' : 'Your pickups'}</h1>
        <nav className="inline-flex rounded-md bg-mint p-1" aria-label="Sections">
          {[['nearby', 'Nearby'], ['pickups', 'My pickups']].map(([id, text]) => (
            <button key={id} onClick={() => setTab(id)} aria-current={tab === id ? 'page' : undefined}
              className={`rounded px-4 py-1.5 text-sm font-semibold ${tab === id ? 'bg-white text-forest' : 'text-forest/60 hover:text-forest'}`}>
              {text}
            </button>
          ))}
        </nav>
      </div>
      {tab === 'nearby'
        ? <NearbyTab profile={profile} onClaimed={() => { setRefreshKey((k) => k + 1); setTab('pickups') }} />
        : <PickupsTab refreshKey={refreshKey} onGoNearby={() => setTab('nearby')} />}
    </div>
  )
}
