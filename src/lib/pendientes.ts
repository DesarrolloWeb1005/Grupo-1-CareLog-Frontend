import type { Pendiente } from '../mocks/agencia'
import { tonoRiesgo } from './riesgo'

export function contarPendientes(lista: readonly Pendiente[]) {
  const conteo = { total: lista.length, audit: 0, disp: 0, risk: 0 }
  for (const pendiente of lista) conteo[pendiente.tipo] += 1
  return conteo
}

export function tonoPendiente(pendiente: Pendiente) {
  if (pendiente.tipo !== 'risk') return pendiente.tono
  return pendiente.riesgo === undefined ? 'neu' : tonoRiesgo(pendiente.riesgo)
}
