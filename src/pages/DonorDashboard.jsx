import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { fmtDateTime, toLocalInput } from '../lib/format'
import MapPicker from '../components/MapPicker'
import {
  btnDanger, btnPrimary, btnQuiet, Countdown, EmptyState, ErrorNote, input, label as labelCls, Loading,
  Spinner, StatusStepper,
} from '../components/ui'

const UNITS = ['servings', 'kg', 'packets']

function DonationForm({ profile, onCreated, onCancel }) {
  const [form, setForm] = useState({
    food_type: '', description: '', quantity: '', unit: 'servings', pickup_address: '',
    expiry: toLocalInput(new Date(Date.now() + 3 * 3600000)),
  })
  const [loc, setLoc] = useState({ lat: profile.lat, lng: profile.lng })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  async function submit(e) {
    e.preventDefault()
    setError(null)
    const expiry = new Date(form.expiry)
    if (Number.isNaN(expiry.getTime()) || expiry.getTime() <= Date.now()) {
      setError('Pick an expiry time in the future.')
      return
    }
    setBusy(true)
    const { error } = await supabase.from('donations').insert({
      donor_id: profile.id,
      food_type: form.food_type.trim(),
      description: form.description.trim() || null,
      quantity: Number(form.quantity),
      unit: form.unit,
      expiry_at: expiry.toISOString(),
      pickup_address: form.pickup_address.trim() || null,
      lat: loc.lat,
      lng: loc.lng,
    })
    setBusy(false)
    if (error) { setError(error.message); return }
    onCreated()
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-lg border border-leaf/40 p-5">
      <h2 className="text-xl font-bold">Post surplus food</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelCls} htmlFor="food_type">Food type</label>
          <input id="food_type" required maxLength={120} placeholder="Vegetable biryani" className={input} value={form.food_type} onChange={set('food_type')} />
        </div>
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <div>
            <label className={labelCls} htmlFor="quantity">Quantity</label>
            <input id="quantity" type="number" required min={1} max={10000} className={input} value={form.quantity} onChange={set('quantity')} />
          </div>
          <div>
            <label className={labelCls} htmlFor="unit">Unit</label>
            <select id="unit" className={input} value={form.unit} onChange={set('unit')}>
              {UNITS.map((u) => <option key={u}>{u}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className={labelCls} htmlFor="expiry">Best before</label>
          <input id="expiry" type="datetime-local" required className={input} value={form.expiry} onChange={set('expiry')} />
        </div>
        <div>
          <label className={labelCls} htmlFor="pickup_address">Pickup address</label>
          <input id="pickup_address" maxLength={300} placeholder="Back gate, Block C" className={input} value={form.pickup_address} onChange={set('pickup_address')} />
        </div>
      </div>
      <div>
        <label className={labelCls} htmlFor="description">Notes for the NGO (optional)</label>
        <textarea id="description" maxLength={500} rows={2} className={input} value={form.description} onChange={set('description')} />
      </div>
      <div>
        <span className={labelCls}>Pickup location</span>
        <p className="mb-2 text-xs text-forest/65">Starts at your registered location. Click the map to move the pin.</p>
        <MapPicker value={loc} onChange={setLoc} height={220} />
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      <div className="flex gap-3">
        <button type="submit" disabled={busy} className={btnPrimary}>{busy && <Spinner className="h-4 w-4" />}Post donation</button>
        <button type="button" onClick={onCancel} className={btnQuiet}>Cancel</button>
      </div>
    </form>
  )
}

function DonationRow({ d, claim, ngo, otp, onWithdraw, withdrawing }) {
  return (
    <li className="rounded-lg border border-forest/15 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold">{d.food_type}</h3>
          <p className="text-sm text-forest/70">
            {d.quantity} {d.unit} · posted {fmtDateTime(d.created_at)}
            {d.pickup_address ? ` · ${d.pickup_address}` : ''}
          </p>
        </div>
        {d.status === 'AVAILABLE' && <Countdown expiry={d.expiry_at} />}
      </div>

      <div className="mt-4 max-w-xl"><StatusStepper status={d.status} /></div>

      {d.status === 'AVAILABLE' && (
        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="text-sm text-forest/70">Waiting for an NGO within 11 km to claim this.</p>
          <button onClick={() => onWithdraw(d.id)} disabled={withdrawing} className={btnDanger}>
            {withdrawing && <Spinner className="h-4 w-4" />}Withdraw
          </button>
        </div>
      )}

      {d.status === 'CLAIMED' && (
        <div className="mt-4 rounded-md bg-mint p-4">
          <p className="text-sm">
            <strong>{ngo?.org_name || ngo?.full_name || 'An NGO'}</strong> is coming to collect.
            {ngo?.phone ? ` Call ${ngo.phone}.` : ''}
          </p>
          <p className="mt-2 text-sm text-forest/75">Give them this code when they arrive:</p>
          <p className="mt-1 font-display text-4xl font-bold tracking-[0.25em] text-leaf" aria-label={`Pickup code ${otp ?? ''}`}>
            {otp ?? '······'}
          </p>
        </div>
      )}

      {d.status === 'IN_TRANSIT' && (
        <p className="mt-4 text-sm text-forest/75">
          {ngo?.org_name || 'The NGO'} verified the code and has the food. It is on its way to the people who need it.
        </p>
      )}
      {d.status === 'DELIVERED' && (
        <p className="mt-4 text-sm font-semibold text-leaf">
          Delivered{claim?.delivered_at ? ` on ${fmtDateTime(claim.delivered_at)}` : ''}. Thank you.
        </p>
      )}
    </li>
  )
}

export default function DonorDashboard() {
  const { profile } = useAuth()
  const [data, setData] = useState({ status: 'loading', donations: [], claims: {}, ngos: {}, otps: {}, error: null })
  const [showForm, setShowForm] = useState(false)
  const [withdrawing, setWithdrawing] = useState(null)
  const [actionError, setActionError] = useState(null)

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setData((s) => ({ ...s, status: 'loading' }))
    const fail = (message) => { if (!silent) setData((s) => ({ ...s, status: 'error', error: message })) }

    const { data: donations, error } = await supabase.from('donations').select('*').order('created_at', { ascending: false })
    if (error) return fail(error.message)
    const { data: claims, error: claimsError } = await supabase
      .from('claims').select('id,donation_id,ngo_id,otp_attempts,otp_verified_at,delivered_at')
    if (claimsError) return fail(claimsError.message)

    const ngoIds = [...new Set(claims.map((c) => c.ngo_id))]
    let ngos = {}
    if (ngoIds.length) {
      const { data: rows, error: ngoError } = await supabase.from('profiles').select('id,full_name,org_name,phone').in('id', ngoIds)
      if (ngoError) return fail(ngoError.message)
      ngos = Object.fromEntries(rows.map((p) => [p.id, p]))
    }
    const otpPairs = await Promise.all(
      donations.filter((d) => d.status === 'CLAIMED').map(async (d) => {
        const { data: code } = await supabase.rpc('get_pickup_otp', { p_donation_id: d.id })
        return [d.id, code]
      })
    )
    setData({
      status: 'ready', donations, error: null, ngos, otps: Object.fromEntries(otpPairs),
      claims: Object.fromEntries(claims.map((c) => [c.donation_id, c])),
    })
  }, [])

  useEffect(() => {
    load()
    const t = setInterval(() => load({ silent: true }), 10000)
    return () => clearInterval(t)
  }, [load])

  async function withdraw(id) {
    setActionError(null)
    setWithdrawing(id)
    const { data: removed, error } = await supabase.from('donations').delete().eq('id', id).select('id')
    setWithdrawing(null)
    if (error) setActionError(error.message)
    else if (!removed?.length) setActionError('An NGO claimed this donation just now, so it cannot be withdrawn.')
    await load({ silent: true })
  }

  const counts = {
    open: data.donations.filter((d) => d.status !== 'DELIVERED').length,
    done: data.donations.filter((d) => d.status === 'DELIVERED').length,
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Your donations</h1>
          {data.status === 'ready' && (
            <p className="text-forest/70">{counts.open} in progress · {counts.done} delivered</p>
          )}
        </div>
        {!showForm && <button onClick={() => setShowForm(true)} className={btnPrimary}>Post surplus food</button>}
      </div>

      {showForm && (
        <DonationForm
          profile={profile}
          onCancel={() => setShowForm(false)}
          onCreated={() => { setShowForm(false); load() }}
        />
      )}

      {actionError && <ErrorNote>{actionError}</ErrorNote>}
      {data.status === 'loading' && <Loading text="Loading your donations…" />}
      {data.status === 'error' && <ErrorNote onRetry={() => load()}>Could not load donations: {data.error}</ErrorNote>}
      {data.status === 'ready' && data.donations.length === 0 && !showForm && (
        <EmptyState
          title="No donations yet"
          action={<button onClick={() => setShowForm(true)} className={btnPrimary}>Post surplus food</button>}
        >
          Post what is left over after service. NGOs within 11 km will see it right away.
        </EmptyState>
      )}
      {data.status === 'ready' && data.donations.length > 0 && (
        <ul className="space-y-4">
          {data.donations.map((d) => (
            <DonationRow
              key={d.id} d={d} claim={data.claims[d.id]} ngo={data.ngos[data.claims[d.id]?.ngo_id]}
              otp={data.otps[d.id]} onWithdraw={withdraw} withdrawing={withdrawing === d.id}
            />
          ))}
        </ul>
      )}
    </div>
  )
}
