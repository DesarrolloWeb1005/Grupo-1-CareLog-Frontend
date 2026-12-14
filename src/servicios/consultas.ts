/** Lecturas de la API. Las acciones (crear, reclamar, resolver…) viven en los demás servicios. */
import type { EstadoTurno } from '../lib/estados'
import { api } from './api'

export interface TurnoApi {
  ID_TURNO: string
  TITULO: string
  ESTADO: EstadoTurno
  FECHA_HORA_INICIO: string
  FECHA_HORA_FIN: string
  FECHA_LIQUIDABLE: string | null
  DIRECCION: string
  LATITUD: number
  LONGITUD: number
  TARIFA_BASE_HORA: number
  HORAS_ESTIMADAS: number
  BONO_URGENCIA: number
  ID_CUIDADOR: string | null
  CLIENTE: string
  PACIENTE: string
  ID_PERSONA?: string | null
  CUIDADOR: string | null
  CERTIFICACIONES: string[]
  REQUIERE_ELEVACION: boolean
  TAREAS: { ID_TAREA: string; DESCRIPCION: string; OBLIGATORIA: boolean; COMPLETADA: boolean }[]
  EN_REVISION: boolean
  DISPUTA_ABIERTA: boolean
  RIESGO: number | null
  HISTORIAL?: { ESTADO_NUEVO: EstadoTurno; FECHA_HORA: string }[]
}

export interface OfertaApi {
  ID_TURNO: string
  TITULO: string
  FECHA_HORA_INICIO: string
  FECHA_HORA_FIN: string
  TARIFA_BASE_HORA: number
  HORAS_ESTIMADAS: number
  BONO_URGENCIA: number
  /** Zona aproximada: el domicilio exacto se conoce al reclamar. */
  LATITUD: number
  LONGITUD: number
  DISTANCIA_KM: number | null
  TAREAS: string[]
  CERTIFICACIONES: string[]
  CERTIFICACIONES_FALTANTES: string[]
  REQUIERE_ELEVACION: boolean
  PUEDE_ELEVAR: boolean
  CONFLICTO: boolean
}

export interface MiCertificacion {
  ID_CUIDADOR_CERT: string
  ID_CERTIFICACION: string
  NOMBRE: string
  VERIFICADA: boolean
  FECHA_VENCIMIENTO: string | null
  MOTIVO_RECHAZO: string | null
}

export interface CuidadorApi {
  ID_USER: string
  NOMBRE: string
  BIOGRAFIA: string | null
  TURNOS: number
  PUNTUALIDAD: number | null
  CERTIFICACIONES: string[]
}

export interface ResumenPagosApi {
  RETENIDO: number
  PAGADO_MES: number
  PENALIZACIONES: number
  TURNOS_RETENIDOS: { ID_TURNO: string; TITULO: string; ESTADO: EstadoTurno; MONTO: number }[]
  MOVIMIENTOS: { ID_ASIENTO: string; TIPO: string; TITULO: string | null; FECHA_HORA: string; MONTO: number }[]
}

export interface GananciasApi {
  SALDO: number
  EN_24H: number
  EN_REVISION: number
  MES: number
  SEMANA: { FECHA: string; MONTO: number }[]
  PENDIENTES: { ID_TURNO: string; TITULO: string; FECHA_LIQUIDABLE: string | null; NETO: number; EN_REVISION: boolean; DISPUTA_ABIERTA: boolean }[]
  MOVIMIENTOS: { ID_MOVIMIENTO: string; TIPO: string; TITULO: string | null; FECHA_HORA: string; MONTO: number }[]
}

export interface AsientoApi {
  ID_ASIENTO: string
  TIPO: string
  TITULO: string | null
  FECHA_HORA: string
  LINEAS: { CUENTA: 'CLIENTE' | 'ESCROW' | 'CUIDADOR' | 'PLATAFORMA' | 'BANCO'; TITULAR: string | null; DEBITO: number; CREDITO: number }[]
}

export interface DisputaApi {
  ID_DISPUTA: string
  TITULO: string
  MOTIVO: string
  FECHA_APERTURA: string
  ABIERTA_POR: string
  CLIENTE: string
  CUIDADOR: string | null
  MONTO_RETENIDO: number
}

export interface RegistroApi {
  ID_REGISTRO: string
  TITULO: string
  PACIENTE: string
  CUIDADOR: string
  ENTRADA_CRUDA: string
  FECHA_ENVIO: string
  PROCESADO: boolean
  REVISABLE: boolean
  ANOMALIAS: { DESCRIPCION: string; SEVERIDAD: string }[]
  MEDICAMENTOS: string[]
  TAREAS_SIN_MARCAR: string[]
  MONTO_RETENIDO: number
  ACLARACIONES: { ID_ACLARACION: string; PREGUNTA: string; RESPUESTA: string | null }[]
}

export interface ResumenAgenciaApi {
  BLOQUEADO: number
  TRABAJOS_FALLIDOS: number
  TURNOS_HOY: number
  POR_ESTADO: Partial<Record<EstadoTurno, number>>
  AUDITORIAS: number
  DISPUTAS: number
}

export interface MiembroApi {
  ID_USER: string
  NOMBRE: string
  CORREO: string
  VERIFICADO: boolean
  PUNTUALIDAD: number | null
  CERTIFICACIONES: {
    ID_CUIDADOR_CERT: string; NOMBRE: string; VERIFICADA: boolean; FECHA_VENCIMIENTO: string | null
    URL_DOCUMENTO: string | null; MOTIVO_RECHAZO: string | null
  }[]
}

export const listarTurnosApi = (signal?: AbortSignal) => api<TurnoApi[]>('/shifts', { signal })
export const obtenerTurnoApi = (id: string, signal?: AbortSignal) => api<TurnoApi>(`/shifts/${id}`, { signal })
export const listarDisponibles = (ubicacion?: { lat: number; lng: number }, signal?: AbortSignal) =>
  api<{ PERFIL_VERIFICADO: boolean; TURNOS: OfertaApi[] }>(
    `/shifts/available${ubicacion ? `?lat=${ubicacion.lat}&lng=${ubicacion.lng}` : ''}`, { signal })
export const listarMisCertificaciones = (signal?: AbortSignal) => api<MiCertificacion[]>('/certifications/me', { signal })
export const listarCuidadoresApi = (signal?: AbortSignal) => api<CuidadorApi[]>('/caregivers', { signal })
export const obtenerCuidadorApi = (id: string, signal?: AbortSignal) => api<CuidadorApi>(`/caregivers/${id}`, { signal })
export const resumenPagos = (signal?: AbortSignal) => api<ResumenPagosApi>('/payments/summary', { signal })
export const obtenerGananciasApi = (signal?: AbortSignal) => api<GananciasApi>('/earnings', { signal })
export const listarLibroMayor = (signal?: AbortSignal) => api<AsientoApi[]>('/ledger', { signal })
export const listarDisputas = (signal?: AbortSignal) => api<DisputaApi[]>('/disputes', { signal })
export const listarRegistros = (signal?: AbortSignal) => api<RegistroApi[]>('/care-records?estado=PENDIENTE', { signal })
export const resumenAgencia = (signal?: AbortSignal) => api<ResumenAgenciaApi>('/agency/summary', { signal })
export const listarEquipo = (signal?: AbortSignal) => api<MiembroApi[]>('/agency/caregivers', { signal })
export const habilitarCuidador = (id: string, VERIFICADO: boolean) =>
  api<{ VERIFICADO: boolean }>(`/agency/caregivers/${id}/verification`, { method: 'PUT', body: { VERIFICADO } })
