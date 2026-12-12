import { useEffect, useRef } from 'react'
import L from 'leaflet'

const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const RADII = [5, 8, 11]

export default function DonationsMap({ center, radiusKm, donations, selectedId, onSelect, height = 380 }) {
  const el = useRef(null)
  const map = useRef(null)
  const ringLayer = useRef(null)
  const pinLayer = useRef(null)
  const onSelectRef = useRef(onSelect)
  onSelectRef.current = onSelect

  useEffect(() => {
    map.current = L.map(el.current, { scrollWheelZoom: false }).setView([center.lat, center.lng], 12)
    L.tileLayer(TILES, { attribution: '&copy; OpenStreetMap contributors', maxZoom: 19 }).addTo(map.current)
    ringLayer.current = L.layerGroup().addTo(map.current)
    pinLayer.current = L.layerGroup().addTo(map.current)
    setTimeout(() => map.current?.invalidateSize(), 0)
    return () => { map.current.remove(); map.current = null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Radius rings + the NGO's own location
  useEffect(() => {
    if (!map.current) return
    ringLayer.current.clearLayers()
    let active = null
    RADII.forEach((r) => {
      const isActive = r === radiusKm
      const circle = L.circle([center.lat, center.lng], {
        radius: r * 1000, color: '#1f7a4d', weight: isActive ? 2.5 : 1,
        dashArray: isActive ? null : '4 6', fillColor: '#1f7a4d', fillOpacity: isActive ? 0.07 : 0,
        interactive: false,
      }).addTo(ringLayer.current)
      L.tooltip({ permanent: true, direction: 'center', className: 'ring-label' })
        .setLatLng([center.lat + r / 111.32, center.lng]).setContent(`${r} km`).addTo(ringLayer.current)
      if (isActive) active = circle
    })
    L.circleMarker([center.lat, center.lng], { radius: 7, color: '#123d2b', weight: 2, fillColor: '#fff', fillOpacity: 1 })
      .bindTooltip('Your location').addTo(ringLayer.current)
    if (active) map.current.fitBounds(active.getBounds(), { padding: [20, 20] })
  }, [center.lat, center.lng, radiusKm])

  // Donation pins
  useEffect(() => {
    if (!map.current) return
    pinLayer.current.clearLayers()
    donations.forEach((d) => {
      const selected = d.id === selectedId
      L.circleMarker([d.lat, d.lng], {
        radius: selected ? 11 : 8, color: '#123d2b', weight: selected ? 3 : 2,
        fillColor: selected ? '#e8a317' : '#1f7a4d', fillOpacity: 1,
      })
        .bindTooltip(`${d.food_type} · ${d.quantity} ${d.unit}`)
        .on('click', () => onSelectRef.current?.(d.id))
        .addTo(pinLayer.current)
    })
  }, [donations, selectedId])

  return <div ref={el} style={{ height }} className="w-full border border-forest/20" />
}
