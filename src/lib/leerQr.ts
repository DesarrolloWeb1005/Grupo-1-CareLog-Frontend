import type { Html5Qrcode } from 'html5-qrcode'
import { cargarImagen, lienzoConMargen } from './descargarQr'

/** El tamaño de la imagen decide si el código se reconoce, así que se prueban varios. */
const ANCHOS = [360, 320, 400, 800, 1200]

export async function leerQrDeImagen(lector: Html5Qrcode, archivo: File): Promise<string> {
  try {
    return await lector.scanFile(archivo, false)
  } catch (error) {
    const url = URL.createObjectURL(archivo)
    try {
      const imagen = await cargarImagen(url)
      for (const ancho of ANCHOS) {
        const blob = await new Promise<Blob | null>(listo => lienzoConMargen(imagen, ancho).toBlob(listo))
        if (!blob) continue
        try {
          return await lector.scanFile(new File([blob], 'qr.png', { type: 'image/png' }), false)
        } catch { /* se prueba el siguiente tamaño */ }
      }
    } finally {
      URL.revokeObjectURL(url)
    }
    throw error
  }
}
