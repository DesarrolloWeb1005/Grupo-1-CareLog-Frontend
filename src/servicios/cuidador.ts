import type { Coordenadas } from '../lib/geo'
import { api } from './api'
import { obtenerSesion } from './sesion'
import { esIdTurno, type TurnoCuidadorApi } from './turnosCuidador'

const intentos = new Map<string, string>()

export async function reclamarTurno(id: string, ubicacion: Coordenadas) {
  const usuario = obtenerSesion()?.usuario.id
  if (!usuario || !esIdTurno(id)) throw new Error('Ingresa el UUID de un turno publicado.')
  const idTurno = id.toLowerCase()
  const clave = `carelog.reclamo.${usuario}.${idTurno}`
  let intento = intentos.get(clave)
  try { intento ??= localStorage.getItem(clave) ?? undefined } catch { /* memoria */ }
  intento ??= crypto.randomUUID()
  intentos.set(clave, intento)
  try { localStorage.setItem(clave, intento) } catch { /* memoria */ }

  const turno = await api<TurnoCuidadorApi>('/shifts/claim', {
    method: 'POST',
    body: { ID_TURNO: idTurno, LATITUD: ubicacion.lat, LONGITUD: ubicacion.lng, CLAVE_INTENTO: intento },
  })
  intentos.delete(clave)
  try { localStorage.removeItem(clave) } catch { /* memoria */ }
  return turno
}

export async function soltarTurno(id: string, motivo: string) {
  const usuario = obtenerSesion()?.usuario.id
  if (!usuario || !esIdTurno(id)) throw new Error('Ingresa el UUID de un turno asignado.')
  const turno = await api<TurnoCuidadorApi>('/shifts/cancel', {
    method: 'POST',
    body: { ID_TURNO: id, MOTIVO: motivo.trim() },
  })
  return turno
}
