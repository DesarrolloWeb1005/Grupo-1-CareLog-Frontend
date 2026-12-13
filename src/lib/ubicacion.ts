import type { Coordenadas } from './geo'

export function ubicacionActual(): Promise<Coordenadas> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Este navegador no tiene acceso al GPS. Abre CareLog en HTTPS o localhost.'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ lat: coords.latitude, lng: coords.longitude }),
      ({ code }) => reject(new Error(code === 1
        ? 'Permite el acceso a la ubicación para continuar.'
        : 'No se pudo obtener tu ubicación. Intenta de nuevo.')),
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 0 },
    )
  })
}
