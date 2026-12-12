import { useEffect, useState } from 'react'
import { timeLeft } from '../lib/format'

export const btn =
  'inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50'
export const btnPrimary = `${btn} bg-leaf text-white hover:bg-forest`
export const btnQuiet = `${btn} border border-forest/20 bg-white text-forest hover:bg-mint`
export const btnDanger = `${btn} border border-clay/40 bg-white text-clay hover:bg-clay/5`
export const input =
  'w-full rounded-md border border-forest/25 bg-white px-3 py-2 text-sm placeholder:text-forest/40 focus:border-leaf'
export const label = 'mb-1 block text-sm font-semibold'

export function Spinner({ className = 'h-5 w-5' }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={`inline-block animate-spin rounded-full border-2 border-leaf/30 border-t-leaf motion-reduce:animate-none ${className}`}
    />
  )
}

export function Loading({ text = 'Loading…' }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-forest/70">
      <Spinner /> <span>{text}</span>
    </div>
  )
}

export function EmptyState({ title, children, action }) {
  return (
    <div className="rounded-lg border border-dashed border-leaf/40 bg-mint/50 px-6 py-12 text-center">
      <h3 className="text-lg font-bold">{title}</h3>
      {children && <p className="mx-auto mt-1 max-w-md text-forest/75">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function ErrorNote({ children, onRetry }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-clay/40 bg-clay/5 px-4 py-3 text-sm text-clay">
      <span>{children}</span>
      {onRetry && <button onClick={onRetry} className="font-semibold underline">Try again</button>}
    </div>
  )
}

export function useNow(intervalMs = 30000) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(t)
  }, [intervalMs])
  return now
}

const TONES = {
  ok: 'bg-mint text-leaf',
  soon: 'bg-sun/20 text-[#8a5f00]',
  expired: 'bg-clay/10 text-clay',
}

export function Countdown({ expiry }) {
  const now = useNow()
  const { label: text, tone } = timeLeft(expiry, now)
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[tone]}`}>{text}</span>
}

const STEPS = [
  ['AVAILABLE', 'Available'],
  ['CLAIMED', 'Claimed'],
  ['IN_TRANSIT', 'In transit'],
  ['DELIVERED', 'Delivered'],
]

export function StatusStepper({ status }) {
  const current = STEPS.findIndex(([k]) => k === status)
  return (
    <ol className="flex items-start" aria-label={`Status: ${status}`}>
      {STEPS.map(([key, text], i) => {
        const done = i < current
        const active = i === current
        return (
          <li key={key} className="flex flex-1 flex-col items-center text-center" aria-current={active ? 'step' : undefined}>
            <div className="flex w-full items-center">
              <span className={`h-0.5 flex-1 ${i === 0 ? 'bg-transparent' : i <= current ? 'bg-leaf' : 'bg-forest/15'}`} />
              <span
                className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${
                  done || (active && key === 'DELIVERED') ? 'bg-leaf text-white' : active ? 'border-2 border-leaf bg-white text-leaf' : 'border border-forest/25 bg-white text-forest/40'
                }`}
              >
                {done || (active && key === 'DELIVERED') ? '✓' : i + 1}
              </span>
              <span className={`h-0.5 flex-1 ${i === STEPS.length - 1 ? 'bg-transparent' : i < current ? 'bg-leaf' : 'bg-forest/15'}`} />
            </div>
            <span className={`mt-1 text-xs ${active ? 'font-semibold text-forest' : 'text-forest/55'}`}>{text}</span>
          </li>
        )
      })}
    </ol>
  )
}
