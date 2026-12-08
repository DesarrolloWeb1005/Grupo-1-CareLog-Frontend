/** Reglas de dinero de la plataforma (ver especificación, Módulo B). */
export const COMISION = 0.1
export const PENALIZACION = 0.5

export interface EntradaPago {
  tarifa: number
  horas: number
  bono?: number
}

export interface Pago {
  base: number
  bruto: number
  comision: number
  neto: number
}

export function calcularPago({ tarifa, horas, bono = 0 }: EntradaPago): Pago {
  const base = tarifa * horas
  const bruto = base + bono
  const comision = +(bruto * COMISION).toFixed(2)
  return { base, bruto, comision, neto: +(bruto - comision).toFixed(2) }
}

/** Penalización por cancelar con menos de 24 h de aviso. */
export function calcularPenalizacion(bruto: number): number {
  return +(bruto * PENALIZACION).toFixed(2)
}

export function dinero(n: number): string {
  return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
