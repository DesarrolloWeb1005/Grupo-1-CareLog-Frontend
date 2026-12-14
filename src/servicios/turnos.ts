import { CATEGORIAS } from '../config/cuidados'
import type { Turno, TareaTurno } from '../mocks/turnos'
import { api } from './api'
import { ErrorApi } from '../lib/errores'

export type TurnoFamilia = Turno & { direccion: string }

export interface CertificacionApi {
  ID_CERTIFICACION: string
  NOMBRE: string
}

export interface PerfilFamiliaApi {
  NOMBRE_PACIENTE: string
  DIRECCION: string
  LATITUD: string | number
  LONGITUD: string | number
  REQUIERE_MEDICACION: boolean
}

interface TurnoApi {
  ID_TURNO: string
  ID_CUIDADOR: string | null
  TITULO: string
  ESTADO: Turno['estado']
  FECHA_HORA_INICIO: string
  FECHA_HORA_FIN: string
  HORAS_ESTIMADAS: string | number
  TARIFA_BASE_HORA: string | number
  BONO_URGENCIA: string | number
  DIRECCION: string
  tareas: { DESCRIPCION: string; OBLIGATORIA: boolean }[]
  certificacionesRequeridas: { certificacion: { NOMBRE: string } }[]
}

const reloj = new Intl.DateTimeFormat('es-HN', {
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'America/Tegucigalpa',
})
const calendario = new Intl.DateTimeFormat('es-HN', {
  weekday: 'short', day: 'numeric', month: 'short', timeZone: 'America/Tegucigalpa',
})

function convertirTurno(turno: TurnoApi): TurnoFamilia {
  const inicio = new Date(turno.FECHA_HORA_INICIO)
  const fin = new Date(turno.FECHA_HORA_FIN)
  const fecha = calendario.formatToParts(inicio)
  const pestana = ['CANCELLED_NO_FEE', 'CANCELLED_WITH_PENALTY', 'COMPLETED', 'SETTLED'].includes(turno.ESTADO)
    ? 'past' : turno.ESTADO === 'IN_PROGRESS' ? 'act' : 'next'
  return {
    id: turno.ID_TURNO, tipo: turno.TITULO, estado: turno.ESTADO, cuidadorId: turno.ID_CUIDADOR,
    icono: CATEGORIAS.find(([tipo]) => tipo === turno.TITULO)?.[1] ?? 'cal',
    para: '', pestana, direccion: turno.DIRECCION,
    diaSemana: fecha.find(p => p.type === 'weekday')?.value ?? '',
    dia: fecha.find(p => p.type === 'day')?.value ?? '',
    mes: fecha.find(p => p.type === 'month')?.value ?? '',
    inicioISO: turno.FECHA_HORA_INICIO, finISO: turno.FECHA_HORA_FIN,
    inicio: reloj.format(inicio), fin: reloj.format(fin),
    horas: Number(turno.HORAS_ESTIMADAS), tarifa: Number(turno.TARIFA_BASE_HORA),
    bono: Number(turno.BONO_URGENCIA),
    tareas: turno.tareas.map(t => ({ descripcion: t.DESCRIPCION, obligatoria: t.OBLIGATORIA })),
    certificaciones: turno.certificacionesRequeridas.map(c => c.certificacion.NOMBRE),
  }
}

export interface NuevoTurno {
  tipo: string
  tarifa: number
  bono: number
  inicioISO: string
  finISO: string
  tareas: TareaTurno[]
  certificaciones: CertificacionApi[]
  perfil: PerfilFamiliaApi
  requiereElevacion: boolean
}

export async function listarTurnos(signal?: AbortSignal) {
  return (await api<TurnoApi[]>('/shifts', { signal })).map(convertirTurno)
}

export async function obtenerTurno(id: string, signal?: AbortSignal) {
  return convertirTurno(await api<TurnoApi>(`/shifts/${encodeURIComponent(id)}`, { signal }))
}

export async function crearTurno(n: NuevoTurno) {
  const turno = await api<{ ID_TURNO: string }>('/shifts', {
    method: 'POST',
    body: {
      TITULO: n.tipo,
      FECHA_HORA_INICIO: n.inicioISO,
      FECHA_HORA_FIN: n.finISO,
      DIRECCION: n.perfil.DIRECCION,
      LATITUD: Number(n.perfil.LATITUD),
      LONGITUD: Number(n.perfil.LONGITUD),
      TARIFA_BASE_HORA: n.tarifa,
      BONO_URGENCIA: n.bono,
      REQUIERE_MEDICACION: n.perfil.REQUIERE_MEDICACION,
      REQUIERE_ELEVACION: n.requiereElevacion,
      IDS_CERTIFICACIONES: n.certificaciones.map(c => c.ID_CERTIFICACION),
      TAREAS: n.tareas.map(t => ({ DESCRIPCION: t.descripcion, OBLIGATORIA: t.obligatoria })),
    },
  })
  return { id: turno.ID_TURNO }
}

export function publicarTurno(id: string) {
  return api('/shifts', { method: 'PUT', body: { ID_TURNO: id } })
}

export function cancelarTurno(id: string, motivo: string) {
  return api('/shifts/cancel', { method: 'POST', body: { ID_TURNO: id, MOTIVO: motivo.trim() } })
}

export function abrirDisputa(id: string, motivo: string, descripcion: string) {
  return api<{ ID_DISPUTA: string }>('/disputes', {
    method: 'POST',
    body: { ID_TURNO: id, MOTIVO: `${motivo}: ${descripcion.trim()}` },
  })
}

export async function generarQr(id: string, tipo: 'entrada' | 'salida') {
  const ruta = tipo === 'entrada' ? 'check-in' : 'check-out'
  const qr = await api<{ TOKEN_QR: string; EXPIRA_EN: string }>(`/shifts/${encodeURIComponent(id)}/${ruta}/qr`, { method: 'POST' })
  const vence = Date.parse(qr?.EXPIRA_EN)
  if (typeof qr?.TOKEN_QR !== 'string' || !qr.TOKEN_QR.trim() || !Number.isFinite(vence)) {
    throw new ErrorApi(502, 'La API no devolvió un código QR válido.')
  }
  return { token: qr.TOKEN_QR, vence }
}

export function explicarConflictoTurno(error: unknown) {
  if (error instanceof ErrorApi && error.status === 409) {
    return `El turno cambió o ya no permite esta acción. ${error.message}`
  }
  return error instanceof Error ? error.message : 'No se pudo completar la acción.'
}
