/** Máquina de estados del turno (ver especificación, Módulo A). */
export const FLUJO = ['DRAFT', 'PUBLISHED', 'CLAIMED', 'IN_PROGRESS', 'COMPLETED', 'SETTLED'] as const

export type EstadoFlujo = (typeof FLUJO)[number]
export type EstadoCancelado = 'CANCELLED_NO_FEE' | 'CANCELLED_WITH_PENALTY'
export type EstadoTurno = EstadoFlujo | EstadoCancelado

export const ETIQUETA_ESTADO: Record<EstadoTurno, string> = {
  DRAFT: 'Borrador',
  PUBLISHED: 'Publicado',
  CLAIMED: 'Asignado',
  IN_PROGRESS: 'En curso',
  COMPLETED: 'Completado',
  SETTLED: 'Pagado',
  CANCELLED_NO_FEE: 'Cancelado · sin cargo',
  CANCELLED_WITH_PENALTY: 'Cancelado · penalización',
}

export const ICONO_ESTADO: Record<EstadoFlujo, string> = {
  DRAFT: 'pen',
  PUBLISHED: 'send',
  CLAIMED: 'user',
  IN_PROGRESS: 'pin',
  COMPLETED: 'check',
  SETTLED: 'dollar',
}

export function esCancelado(e: EstadoTurno): e is EstadoCancelado {
  return e.startsWith('CANCELLED')
}

/** Posición del estado en la línea de tiempo (los cancelados se ubican donde se cortó el flujo). */
export function indiceEstado(e: EstadoTurno): number {
  if (e === 'CANCELLED_NO_FEE') return 1
  if (e === 'CANCELLED_WITH_PENALTY') return 2
  return FLUJO.indexOf(e)
}
