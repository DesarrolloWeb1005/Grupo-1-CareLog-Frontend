/** Lado del código y margen blanco: el lector falla con imágenes mucho más chicas o grandes. */
const LADO = 360
const MARGEN = 24

/** Dibuja la imagen centrada sobre blanco, con el ancho pedido. */
export function lienzoConMargen(imagen: HTMLImageElement, ancho: number) {
  const alto = Math.round((imagen.height / imagen.width) * ancho)
  const lienzo = document.createElement('canvas')
  lienzo.width = ancho + 2 * MARGEN
  lienzo.height = alto + 2 * MARGEN
  const dibujo = lienzo.getContext('2d')!
  dibujo.fillStyle = '#fff'
  dibujo.fillRect(0, 0, lienzo.width, lienzo.height)
  dibujo.drawImage(imagen, MARGEN, MARGEN, ancho, alto)
  return lienzo
}

export async function cargarImagen(src: string) {
  const imagen = new Image()
  imagen.src = src
  await imagen.decode()
  return imagen
}

/** Guarda el SVG del código QR como imagen PNG, que el cuidador puede subir o abrir. */
export async function descargarQr(svg: SVGElement | null | undefined, nombre: string) {
  if (!svg) throw new Error('No hay código QR')
  const imagen = await cargarImagen(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`)
  const enlace = document.createElement('a')
  enlace.href = lienzoConMargen(imagen, LADO).toDataURL('image/png')
  enlace.download = nombre
  enlace.click()
}
