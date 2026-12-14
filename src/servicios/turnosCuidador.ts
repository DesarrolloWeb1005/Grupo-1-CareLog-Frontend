import type { TurnoApi } from './consultas'

export type TurnoCuidadorApi = TurnoApi

export const esIdTurno = (valor: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(valor)
