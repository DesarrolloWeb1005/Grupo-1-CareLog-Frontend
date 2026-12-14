import type { Asignado } from '../mocks/cuidador'
import type { Coordenadas } from '../lib/geo'
import { api } from './api'
import { obtenerSesion } from './sesion'
import { consultarTurnosCuidador, esIdTurno, guardarTurnoCuidador, type TurnoCuidadorApi } from './turnosCuidador'

const intentos = new Map<string, string>()
const zona = 'America/Tegucigalpa'
const dia = new Intl.DateTimeFormat('es-HN', { day: 'numeric', timeZone: zona })
const semana = new Intl.DateTimeFormat('es-HN', { weekday: 'short', timeZone: zona })
const hora = new Intl.DateTimeFormat('es-HN', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: zona })

export interface AsignacionCuidador extends Asignado {
  estado: TurnoCuidadorApi['ESTADO']
}

export async function listarAsignados(signal?: AbortSignal): Promise<AsignacionCuidador[]> {
  const turnos = await consultarTurnosCuidador(signal)
  return turnos.map((turno): AsignacionCuidador => {
    const inicio = new Date(turno.FECHA_HORA_INICIO)
    const fin = new Date(turno.FECHA_HORA_FIN)
    return {
      id: turno.ID_TURNO, diaSemana: semana.format(inicio), dia: dia.format(inicio),
      horario: `${hora.format(inicio)}–${hora.format(fin)}`, paciente: turno.TITULO, icono: 'heart',
      horasRestantes: (inicio.getTime() - Date.now()) / 3_600_000,
      soltado: turno.ESTADO.startsWith('CANCELLED'),
      estado: turno.ESTADO,
    }
  })
}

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
  guardarTurnoCuidador(usuario, turno)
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
  return guardarTurnoCuidador(usuario, turno)
}
