export interface Coordenadas {
  lat: number;
  lng: number;
}

const RADIO_TIERRA_METROS = 6_371_000;

function radianes(grados: number): number {
  return (grados * Math.PI) / 180;
}

/**
 * Distancia en línea recta sobre la superficie terrestre.
 * No representa distancia por carretera ni tiempo de viaje.
 */
export function distanciaMetros(a: Coordenadas, b: Coordenadas): number {
  const lat1 = radianes(a.lat);
  const lat2 = radianes(b.lat);

  const diferenciaLat = radianes(b.lat - a.lat);
  const diferenciaLng = radianes(b.lng - a.lng);

  const h =
    Math.sin(diferenciaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(diferenciaLng / 2) ** 2;

  return 2 * RADIO_TIERRA_METROS * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Mueve una ubicación hacia el norte cierta cantidad de metros.
 * Se utiliza únicamente para simular la posición del cuidador.
 */
export function desplazarAlNorte(
  origen: Coordenadas,
  metros: number,
): Coordenadas {
  return {
    lat: origen.lat + (metros / RADIO_TIERRA_METROS) * (180 / Math.PI),
    lng: origen.lng,
  };
}
