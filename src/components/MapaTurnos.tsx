import { useEffect } from 'react'
import L from 'leaflet'
import { Circle, MapContainer, Marker, TileLayer, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { MI_UBICACION } from '../mocks/cuidador'
import type { Coordenadas } from '../lib/geo'

export interface PinMapa extends Coordenadas {
  id: string
  etiqueta: string
}

interface MapaTurnosProps {
  pins: PinMapa[]
  seleccionado?: string
  onElegir?: (id: string) => void
  radioKm?: number
  alto?: number
  centroRadio?: Coordenadas
  ubicacionCuidador?: Coordenadas
  onMoverCuidador?: (posicion: Coordenadas) => void
  zoom?: number
}

/** Marcador propio: evita las imágenes por defecto de Leaflet, que Vite no resuelve. */
function icono(clase: string, texto = '') {
  const nodo = document.createElement('span')
  nodo.textContent = texto
  return L.divIcon({ className: clase, html: nodo, iconSize: undefined })
}

function Centrar({ lat, lng }: Coordenadas) {
  const mapa = useMap()
  useEffect(() => { mapa.panTo([lat, lng]) }, [mapa, lat, lng])
  return null
}

/**
 * Mapa con Leaflet y OpenStreetMap (sin clave) para buscar turnos.
 * El círculo es visual; las validaciones se hacen con Haversine.
 */
export function MapaTurnos({
  pins,
  seleccionado,
  onElegir,
  radioKm = 10,
  alto = 280,
  centroRadio = MI_UBICACION,
  ubicacionCuidador = MI_UBICACION,
  onMoverCuidador,
  zoom = 13,
}: MapaTurnosProps) {
  // Se centra en el turno elegido; sin elección, en la zona de búsqueda.
  const foco = pins.find(p => p.id === seleccionado) ?? centroRadio

  return (
    <div className="issue48-mapa" style={{ height: alto, width: '100%' }}>
      <MapContainer center={[foco.lat, foco.lng]} zoom={zoom} scrollWheelZoom style={{ height: '100%', width: '100%' }}>
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          maxZoom={19}
        />
        <Circle center={[centroRadio.lat, centroRadio.lng]} radius={radioKm * 1000} interactive={false}
          pathOptions={{ color: '#1AA3D9', weight: 2, fillOpacity: 0.12 }} />
        <Marker
          position={[ubicacionCuidador.lat, ubicacionCuidador.lng]}
          icon={icono('mapa-yo')}
          title="Posición del cuidador"
          draggable={Boolean(onMoverCuidador)}
          eventHandlers={{ dragend: e => onMoverCuidador?.((e.target as L.Marker).getLatLng()) }}
        />
        {pins.map(pin => (
          <Marker
            key={pin.id}
            position={[pin.lat, pin.lng]}
            icon={icono(pin.id === seleccionado ? 'mapa-pin on' : 'mapa-pin', pin.etiqueta)}
            title={pin.etiqueta}
            zIndexOffset={pin.id === seleccionado ? 1000 : 0}
            eventHandlers={{ click: () => onElegir?.(pin.id) }}
          />
        ))}
        <Centrar lat={foco.lat} lng={foco.lng} />
      </MapContainer>
    </div>
  )
}
