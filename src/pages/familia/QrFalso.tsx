/**
 * QR ilustrativo (patrón determinista a partir del token) solo para la pantalla.
 * Steve (S2): reemplazar por un QR real del token que devuelve `POST /shifts/:id/check-in/qr`
 * (por ejemplo con la librería `qrcode.react`).
 */
const N = 25
const enBuscador = (x: number, y: number) => (x < 8 && y < 8) || (x >= N - 8 && y < 8) || (x < 8 && y >= N - 8)

function celdasDe(token: string) {
  let h = 2166136261
  for (const ch of token) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0
  const celdas: { x: number; y: number }[] = []
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0
      if (!enBuscador(x, y) && (h & 0xffff) / 0xffff > 0.52) celdas.push({ x, y })
    }
  return celdas
}

export function QrFalso({ token, tamano = 240 }: { token: string; tamano?: number }) {
  const celdas = celdasDe(token)

  const buscador = (ox: number, oy: number) => (
    <g key={`${ox}-${oy}`}>
      <rect x={ox} y={oy} width="7" height="7" fill="currentColor" />
      <rect x={ox + 1} y={oy + 1} width="5" height="5" fill="var(--surface)" />
      <rect x={ox + 2} y={oy + 2} width="3" height="3" fill="currentColor" />
    </g>
  )
  return (
    <svg viewBox={`-1 -1 ${N + 2} ${N + 2}`} width={tamano} height={tamano} role="img" aria-label="Código QR del turno" shapeRendering="crispEdges" style={{ color: 'var(--text)', background: 'var(--surface)', borderRadius: 12 }}>
      {celdas.map(({ x, y }) => <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="currentColor" />)}
      {buscador(0, 0)}
      {buscador(N - 7, 0)}
      {buscador(0, N - 7)}
    </svg>
  )
}
