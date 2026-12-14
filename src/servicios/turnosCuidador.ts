import type { EstadoTurno } from '../lib/estados'
import { api } from './api'

export function consultarTurnosCuidador(signal?: AbortSignal) {
  return api<TurnoCuidadorApi[]>('/shifts', { signal })
}

export function consultarTurnoCuidador(id: string, signal?: AbortSignal) {
  return api<TurnoCuidadorApi>(`/shifts/${encodeURIComponent(id)}`, { signal })
}

/** Datos confirmados por una acción del API; no hay consulta de turnos propios. */
export interface TurnoCuidadorApi {
  ID_TURNO: string
  ESTADO: EstadoTurno
  TITULO: string
  DIRECCION: string
  FECHA_HORA_INICIO: string
  FECHA_HORA_FIN: string
  LATITUD: string | number
  LONGITUD: string | number
}

const memoria = new Map<string, TurnoCuidadorApi[]>()
const clave = (usuario: string) => `carelog.turnos.cuidador.${usuario}`
export const esIdTurno = (valor: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(valor)

export function turnosGuardados(usuario: string): TurnoCuidadorApi[] {
  try {
    const guardado = localStorage.getItem(clave(usuario))
    const valor: unknown = guardado === null ? undefined : JSON.parse(guardado)
    if (Array.isArray(valor)) return valor as TurnoCuidadorApi[]
  } catch {
    // La caché en memoria permite seguir si el almacenamiento está bloqueado.
  }
  return memoria.get(usuario) ?? []
}

export function guardarTurnoCuidador(usuario: string, turno: TurnoCuidadorApi) {
  const registros = [turno, ...turnosGuardados(usuario).filter(t => t.ID_TURNO !== turno.ID_TURNO)]
  memoria.set(usuario, registros)
  try { localStorage.setItem(clave(usuario), JSON.stringify(registros)) } catch {
    // Se conserva la respuesta en memoria durante esta sesión.
  }
  return turno
}
