import { useEffect } from "react";
import {
  APIProvider,
  Circle,
  Map,
  Marker,
  useMap,
} from "@vis.gl/react-google-maps";
import { MI_UBICACION } from "../mocks/cuidador";
import type { Coordenadas } from "../lib/geo";

export interface PinMapa extends Coordenadas {
  id: string;
  etiqueta: string;
}

interface MapaTurnosProps {
  pins: PinMapa[];
  seleccionado?: string;
  onElegir?: (id: string) => void;
  radioKm?: number;
  alto?: number;
  centroRadio?: Coordenadas;
  ubicacionCuidador?: Coordenadas;
  onMoverCuidador?: (posicion: Coordenadas) => void;
  zoom?: number;
}

function CentrarSeleccion({ lat, lng }: { lat?: number; lng?: number }) {
  const mapa = useMap();

  useEffect(() => {
    if (lat !== undefined && lng !== undefined) {
      mapa?.panTo({ lat, lng });
    }
  }, [mapa, lat, lng]);

  return null;
}

/**
 * Google Maps para búsqueda de turnos y validación de llegada.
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
  const apiKey = (import.meta.env.VITE_GOOGLE_MAPS_KEY ?? "").trim();

  if (!apiKey) {
    return (
      <div
        className="issue48-mapa-aviso"
        style={{ minHeight: alto }}
        role="status"
      >
        <strong>Google Maps no está configurado</strong>

        <p>
          Agregá VITE_GOOGLE_MAPS_KEY al archivo .env y reiniciá Vite para
          mostrar el mapa.
        </p>

        <small>
          La búsqueda de turnos y los cálculos de distancia siguen funcionando
          sin el mapa.
        </small>
      </div>
    );
  }
  const pinSeleccionado = pins.find((p) => p.id === seleccionado);

  return (
    <div
      className="issue48-mapa"
      style={{
        height: alto,
        width: "100%",
      }}
    >
      <APIProvider apiKey={apiKey}>
        <Map
          defaultCenter={centroRadio}
          defaultZoom={zoom}
          reuseMaps
          gestureHandling="greedy"
          disableDefaultUI={false}
          style={{
            height: "100%",
            width: "100%",
          }}
        >
          <Circle
            center={centroRadio}
            radius={radioKm * 1000}
            strokeColor="#1AA3D9"
            strokeOpacity={0.9}
            strokeWeight={2}
            fillColor="#1AA3D9"
            fillOpacity={0.12}
            clickable={false}
          />

          <Marker
            position={ubicacionCuidador}
            title="Posición del cuidador"
            draggable={Boolean(onMoverCuidador)}
            onDragEnd={
              onMoverCuidador
                ? (evento) => {
                    const posicion = evento.latLng;

                    if (!posicion) return;

                    onMoverCuidador({
                      lat: posicion.lat(),
                      lng: posicion.lng(),
                    });
                  }
                : undefined
            }
          />

          {pins.map((pin) => (
            <Marker
              key={pin.id}
              position={{
                lat: pin.lat,
                lng: pin.lng,
              }}
              title={`${pin.id}: ${pin.etiqueta}`}
              label={{
                text: pin.etiqueta,
                color: "#123B4A",
                fontSize: "11px",
                fontWeight: "700",
              }}
              zIndex={pin.id === seleccionado ? 20 : 1}
              onClick={() => onElegir?.(pin.id)}
            />
          ))}

          <CentrarSeleccion
            lat={pinSeleccionado?.lat}
            lng={pinSeleccionado?.lng}
          />
        </Map>
      </APIProvider>
    </div>
  );
}
