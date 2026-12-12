export function timeLeft(expiryIso, now = Date.now()) {
  const ms = new Date(expiryIso).getTime() - now
  if (ms <= 0) return { label: 'Expired', tone: 'expired' }
  const mins = Math.floor(ms / 60000)
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return { label: h > 0 ? `${h}h ${m}m left` : `${m}m left`, tone: ms < 2 * 3600000 ? 'soon' : 'ok' }
}

export const fmtDateTime = (iso) =>
  new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(iso))

export function toLocalInput(date) {
  const p = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}T${p(date.getHours())}:${p(date.getMinutes())}`
}

export const DEFAULT_CENTER = { lat: 17.385, lng: 78.4867 }
