import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import { DEFAULT_CENTER } from '../lib/format'
import { btnQuiet } from './ui'

const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const ATTRIBUTION = '&copy; OpenStreetMap contributors'

export default function MapPicker({ value, onChange, height = 240 }) {
  const el = useRef(null)
  const map = useRef(null)
  const marker = useRef(null)
  const onChangeRef = useRef(onChange)
  const [geoError, setGeoError] = useState(null)
  onChangeRef.current = onChange

  useEffect(() => {
    const start = value ?? DEFAULT_CENTER
    map.current = L.map(el.current).setView([start.lat, start.lng], value ? 14 : 11)
    L.tileLayer(TILES, { attribution: ATTRIBUTION, maxZoom: 19 }).addTo(map.current)
    map.current.on('click', (e) => onChangeRef.current({ lat: e.latlng.lat, lng: e.latlng.lng }))
    setTimeout(() => map.current?.invalidateSize(), 0)
    return () => { map.current.remove(); map.current = null; marker.current = null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!map.current || !value) return
    if (!marker.current) {
      marker.current = L.circleMarker([value.lat, value.lng], { radius: 9, color: '#123d2b', weight: 2, fillColor: '#1f7a4d', fillOpacity: 1 }).addTo(map.current)
    } else {
      marker.current.setLatLng([value.lat, value.lng])
    }
  }, [value])

  function useMyLocation() {
    setGeoError(null)
    if (!navigator.geolocation) { setGeoError('This browser cannot share your location. Click the map instead.'); return }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        onChangeRef.current(next)
        map.current?.setView([next.lat, next.lng], 15)
      },
      () => setGeoError('Location permission was denied. Click the map to place the pin instead.')
    )
  }

  return (
    <div>
      <div ref={el} style={{ height }} className="w-full border border-forest/20" />
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button type="button" onClick={useMyLocation} className={btnQuiet}>Use my current location</button>
        <span className="text-xs text-forest/65">
          {value ? `Pin at ${value.lat.toFixed(4)}, ${value.lng.toFixed(4)}` : 'Click the map to drop a pin.'}
        </span>
      </div>
      {geoError && <p role="alert" className="mt-1 text-xs text-clay">{geoError}</p>}
    </div>
  )
}
