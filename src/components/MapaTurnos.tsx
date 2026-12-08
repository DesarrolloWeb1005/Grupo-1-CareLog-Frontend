import { useMemo } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Circle, MapContainer, Marker, TileLayer, useMap } from 'react-leaflet'
import { useEffect } from 'react'
import { MI_UBICACION } from '../mocks/cuidador'

export interface PinMapa {
  id: string
  lat: number
  lng: number
  etiqueta: string
}

function Centrar({ lat, lng }: { lat: number; lng: number }) {
  const mapa = useMap()
  useEffect(() => {
    mapa.panTo([lat, lng], { animate: true })
  }, [lat, lng, mapa])
  return null
}

/** Mapa de turnos (Leaflet + OpenStreetMap) con la geocerca de búsqueda y un pin por turno. */
export function MapaTurnos({
  pins,
  seleccionado,
  onElegir,
  radioKm = 10,
  alto = 280,
}: {
  pins: PinMapa[]
  seleccionado?: string
  onElegir: (id: string) => void
  radioKm?: number
  alto?: number
}) {
  const iconoPin = useMemo(
    () => (p: PinMapa) =>
      L.divIcon({
        className: 'pin-leaflet',
        html: `<span class="mpin ${p.id === seleccionado ? 'sel' : ''}" style="position:static;transform:none"><span style="top:-26px">${p.etiqueta}</span><svg class="i" viewBox="0 0 24 24" style="width:34px;height:34px"><path fill="currentColor" d="M12 22s-7.5-6.6-7.5-12.3a7.5 7.5 0 1 1 15 0C19.5 15.4 12 22 12 22z"/><circle cx="12" cy="9.8" r="2.7" fill="#fff"/></svg></span>`,
        iconSize: [34, 34],
        iconAnchor: [17, 34],
      }),
    [seleccionado],
  )
  const iconoYo = useMemo(
    () => L.divIcon({ className: 'pin-leaflet', html: '<span style="display:block;width:16px;height:16px;border-radius:50%;background:var(--text);border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4)"></span>', iconSize: [16, 16], iconAnchor: [8, 8] }),
    [],
  )
  const sel = pins.find((p) => p.id === seleccionado)

  return (
    <div style={{ height: alto, width: '100%' }}>
      <MapContainer center={[MI_UBICACION.lat, MI_UBICACION.lng]} zoom={13} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <Circle center={[MI_UBICACION.lat, MI_UBICACION.lng]} radius={radioKm * 1000} pathOptions={{ color: '#1AA3D9', dashArray: '6 6', fillOpacity: 0.06, weight: 2 }} />
        <Marker position={[MI_UBICACION.lat, MI_UBICACION.lng]} icon={iconoYo} interactive={false} />
        {pins.map((p) => (
          <Marker key={p.id + (p.id === seleccionado ? 's' : '')} position={[p.lat, p.lng]} icon={iconoPin(p)} eventHandlers={{ click: () => onElegir(p.id) }} />
        ))}
        {sel && <Centrar lat={sel.lat} lng={sel.lng} />}
      </MapContainer>
    </div>
  )
}
