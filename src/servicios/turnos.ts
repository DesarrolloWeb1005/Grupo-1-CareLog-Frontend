import type { Cuidador, TareaTurno, Turno } from '../mocks/turnos'
import { fechas, iconoDeTurno, inicialesDeNombre } from '../lib/fechas'
import { listarMetodosPago, type MetodoPago } from './metodosPago'
import { api } from './api'
import {
  listarCuidadoresApi, listarTurnosApi, obtenerCuidadorApi, obtenerTurnoApi, resumenPagos,
  type CuidadorApi, type ResumenPagosApi, type TurnoApi,
} from './consultas'
import { ErrorApi } from '../lib/errores'

export type TurnoFamilia = Turno & { direccion?: string; historial?: Record<string, string> }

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

export function aTurno(t: TurnoApi): TurnoFamilia {
  const inicio = t.FECHA_HORA_INICIO
  return {
    id: t.ID_TURNO, tipo: t.TITULO, icono: iconoDeTurno(t.TITULO), para: t.PACIENTE ?? '',
    diaSemana: fechas.diaSemana(inicio), dia: fechas.dia(inicio), mes: fechas.mes(inicio),
    inicio: fechas.hora(inicio), fin: fechas.hora(t.FECHA_HORA_FIN), inicioISO: inicio, finISO: t.FECHA_HORA_FIN,
    horas: Number(t.HORAS_ESTIMADAS), tarifa: Number(t.TARIFA_BASE_HORA), bono: Number(t.BONO_URGENCIA),
    estado: t.ESTADO, enDisputa: t.DISPUTA_ABIERTA, cuidadorId: t.ID_CUIDADOR, direccion: t.DIRECCION, auditoria: t.EN_REVISION && t.ESTADO === 'COMPLETED',
    pestana: ['CANCELLED_NO_FEE', 'CANCELLED_WITH_PENALTY', 'COMPLETED', 'SETTLED'].includes(t.ESTADO)
      ? 'past' : t.ESTADO === 'IN_PROGRESS' ? 'act' : 'next',
    tareas: (t.TAREAS ?? []).map(x => ({ descripcion: x.DESCRIPCION, obligatoria: x.OBLIGATORIA, completada: x.COMPLETADA })),
    certificaciones: t.CERTIFICACIONES ?? [],
    historial: Object.fromEntries((t.HISTORIAL ?? []).map(h => [h.ESTADO_NUEVO, fechas.completa(h.FECHA_HORA)])),
  }
}

export interface NuevoTurno {
  tipo: string
  icono: string
  para: string
  diaSemana: string
  dia: string
  mes: string
  inicio: string
  horas: number
  tarifa: number
  bono: number
  inicioISO: string
  finISO: string
  tareas: TareaTurno[]
  certificaciones: CertificacionApi[]
  perfil: PerfilFamiliaApi
  ubicacion: { direccion: string; lat: number; lng: number }
  persona?: { ID_PERSONA: string; NOMBRE: string; REQUIERE_MEDICACION: boolean } | null
  requiereElevacion: boolean
}

export const listarTurnos = async (signal?: AbortSignal) => (await listarTurnosApi(signal)).map(aTurno)
export const obtenerTurno = async (id: string, signal?: AbortSignal) => aTurno(await obtenerTurnoApi(id, signal))

const aCuidador = (c: CuidadorApi): Cuidador => ({
  id: c.ID_USER, nombre: c.NOMBRE, iniciales: inicialesDeNombre(c.NOMBRE), rol: c.BIOGRAFIA ?? 'Cuidador',
  certificaciones: c.CERTIFICACIONES, turnos: c.TURNOS,
  puntualidad: c.PUNTUALIDAD === null ? 'sin llegadas' : `${c.PUNTUALIDAD} %`,
})
export const listarCuidadores = async (signal?: AbortSignal) => (await listarCuidadoresApi(signal)).map(aCuidador)
export const obtenerCuidador = async (id: string, signal?: AbortSignal) => aCuidador(await obtenerCuidadorApi(id, signal))

/** Crea un borrador, o reemplaza el indicado en `editarId`. */
export async function crearTurno(n: NuevoTurno & { editarId?: string }): Promise<TurnoFamilia> {
  const turno = await api<TurnoApi>(n.editarId ? `/shifts/${n.editarId}` : '/shifts', {
    method: n.editarId ? 'PUT' : 'POST',
    body: {
      TITULO: n.tipo,
      FECHA_HORA_INICIO: n.inicioISO,
      FECHA_HORA_FIN: n.finISO,
      DIRECCION: n.ubicacion.direccion.trim(),
      LATITUD: n.ubicacion.lat,
      LONGITUD: n.ubicacion.lng,
      TARIFA_BASE_HORA: n.tarifa,
      BONO_URGENCIA: n.bono,
      ID_PERSONA: n.persona?.ID_PERSONA,
      REQUIERE_MEDICACION: n.persona?.REQUIERE_MEDICACION ?? n.perfil.REQUIERE_MEDICACION,
      REQUIERE_ELEVACION: n.requiereElevacion,
      IDS_CERTIFICACIONES: n.certificaciones.map(c => c.ID_CERTIFICACION),
      TAREAS: n.tareas.map(t => ({ DESCRIPCION: t.descripcion, OBLIGATORIA: t.obligatoria })),
    },
  })
  return aTurno({ ...turno, PACIENTE: n.para })
}

export async function publicarTurno(id: string) {
  return aTurno(await api<TurnoApi>('/shifts', { method: 'PUT', body: { ID_TURNO: id } }))
}

export async function cancelarTurno(id: string, motivo: string) {
  return aTurno(await api<TurnoApi>('/shifts/cancel', { method: 'POST', body: { ID_TURNO: id, MOTIVO: motivo.trim() } }))
}

export function abrirDisputa(id: string, motivo: string, descripcion: string) {
  return api<{ ID_DISPUTA: string }>('/disputes', {
    method: 'POST',
    body: { ID_TURNO: id, MOTIVO: `${motivo}: ${descripcion.trim()}` },
  })
}

export async function generarQr(id: string, tipo: 'entrada' | 'salida') {
  const ruta = tipo === 'entrada' ? 'check-in' : 'check-out'
  const qr = await api<{ TOKEN_QR: string; EXPIRA_EN: string }>(`/shifts/${id}/${ruta}/qr`, { method: 'POST' })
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

export type PagosFamilia = ResumenPagosApi & { metodos: MetodoPago[] }

export async function obtenerResumenPagos(signal?: AbortSignal): Promise<PagosFamilia> {
  const [resumen, metodos] = await Promise.all([resumenPagos(signal), listarMetodosPago(signal)])
  return { ...resumen, metodos }
}
