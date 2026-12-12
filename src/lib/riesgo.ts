const niveles = {
  bajo: { tono: 'ok', color: 'var(--acc)', texto: 'var(--text-2)' },
  medio: { tono: 'warn', color: 'var(--warn)', texto: 'var(--warn-text)' },
  alto: { tono: 'bad', color: 'var(--danger)', texto: 'var(--danger-text)' },
} as const

export function nivelRiesgo(puntaje: number): keyof typeof niveles {
  if (!Number.isFinite(puntaje) || puntaje < 0 || puntaje > 100) {
    throw new RangeError('El riesgo debe estar entre 0 y 100')
  }
  if (puntaje > 75) return 'alto'
  return puntaje > 50 ? 'medio' : 'bajo'
}

export const tonoRiesgo = (puntaje: number) => niveles[nivelRiesgo(puntaje)].tono
export const colorRiesgo = (puntaje: number) => niveles[nivelRiesgo(puntaje)].color
export const textoRiesgo = (puntaje: number) => niveles[nivelRiesgo(puntaje)].texto
