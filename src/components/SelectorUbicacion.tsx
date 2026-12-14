import { useEffect, useState } from 'react'
import L from 'leaflet'
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { Button, Note } from './ui'
import { ubicacionActual } from '../lib/ubicacion'
import type { Coordenadas } from '../lib/geo'

export interface Ubicacion extends Coordenadas {
  direccion: string
}

const icono = L.divIcon({ className: 'mapa-yo', iconSize: undefined })

/** Mueve el pin al tocar el mapa y lo mantiene a la vista. */
function Seguir({ lat, lng, onElegir }: Coordenadas & { onElegir: (c: Coordenadas) => void }) {
  const mapa = useMap()
  useMapEvents({ click: e => onElegir(e.latlng) })
  useEffect(() => { mapa.panTo([lat, lng]) }, [mapa, lat, lng])
  return null
}

/** Punto y dirección donde se hará el turno. Parte de la ubicación recibida y se puede cambiar. */
export function SelectorUbicacion({ valor, inicial, onCambiar }: {
  valor: Ubicacion
  inicial: Ubicacion
  onCambiar: (u: Ubicacion) => void
}) {
  const [aviso, setAviso] = useState('')
  const movido = valor.lat !== inicial.lat || valor.lng !== inicial.lng
  const mover = ({ lat, lng }: Coordenadas) => {
    setAviso('')
    // La API admite 6 decimales como máximo.
    onCambiar({ ...valor, lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) })
  }

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <p className="sub">Tocá el mapa o arrastrá el punto. El cuidador deberá estar a menos de 100 m para marcar su llegada.</p>
      <div className="issue48-mapa" style={{ height: 300 }}>
        <MapContainer center={[valor.lat, valor.lng]} zoom={16} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            maxZoom={19}
          />
          <Marker position={[valor.lat, valor.lng]} icon={icono} title="Lugar del turno" draggable
            eventHandlers={{ dragend: e => mover((e.target as L.Marker).getLatLng()) }} />
          <Seguir lat={valor.lat} lng={valor.lng} onElegir={mover} />
        </MapContainer>
      </div>
      <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
        <Button sm icon="pin" onClick={() => void ubicacionActual().then(mover, (e: Error) => setAviso(e.message))}>Usar mi ubicación actual</Button>
        {(movido || valor.direccion !== inicial.direccion) && <Button sm variante="ghost" onClick={() => { setAviso(''); onCambiar(inicial) }}>Restablecer</Button>}
      </div>
      <label style={{ display: 'grid', gap: 6 }}>
        <span className="sub">Dirección y referencias</span>
        <input className="issue49-hora" style={{ width: '100%' }} value={valor.direccion} maxLength={200}
          onChange={e => onCambiar({ ...valor, direccion: e.target.value })} />
      </label>
      {movido && valor.direccion === inicial.direccion && <Note tone="warn" icon="pin">Cambiaste el punto. Revisá que la dirección escrita corresponda.</Note>}
      {!valor.direccion.trim() && <Note tone="warn" icon="alert">Escribí la dirección del turno.</Note>}
      {aviso && <p role="alert">{aviso}</p>}
    </div>
  )
}
