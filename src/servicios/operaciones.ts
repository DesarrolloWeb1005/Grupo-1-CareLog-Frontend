/** Acciones de tareas, incidentes, retiros, invitaciones, aclaraciones y colas. */
import { api } from './api'

export const marcarTarea = (idTurno: string, idTarea: string, COMPLETADA: boolean) =>
  api(`/shifts/${idTurno}/tasks/${idTarea}`, { method: 'PUT', body: { COMPLETADA } })

export const TIPOS_INCIDENTE: [string, string, string][] = [
  ['CAIDA', 'walk', 'Caída'],
  ['SALUD', 'heart', 'Salud'],
  ['MEDICINA', 'pill', 'Medicina'],
  ['SEGURIDAD', 'door', 'Seguridad'],
  ['CONDUCTA', 'users', 'Conducta'],
  ['OTRO', 'more', 'Otro'],
]

export type Gravedad = 'BAJA' | 'MEDIA' | 'ALTA'
export interface NuevoIncidente {
  ID_TURNO: string
  TIPO: string
  GRAVEDAD: Gravedad
  NOTA: string
  AVISAR_FAMILIA: boolean
  CLAVE_INTENTO: string
}
export const reportarIncidente = (body: NuevoIncidente) => api('/incidents', { method: 'POST', body })

export interface IncidenteApi {
  ID_INCIDENTE: string
  TITULO: string
  CUIDADOR: string
  TIPO: string
  GRAVEDAD: Gravedad
  NOTA: string
  FECHA_HORA: string
}
export const listarIncidentes = (signal?: AbortSignal) => api<IncidenteApi[]>('/incidents', { signal })

export const retirarSaldo = (body: { MONTO: number; CUENTA: string; CLAVE_INTENTO: string }) =>
  api('/withdrawals', { method: 'POST', body })

export const invitarCuidador = (CORREO: string) =>
  api<{ CORREO: string; TOKEN: string; FECHA_EXPIRA: string }>('/agency/invitations', { method: 'POST', body: { CORREO } })

export const rechazarCertificacion = (id: string, MOTIVO: string) =>
  api(`/certifications/${id}/rejection`, { method: 'PUT', body: { MOTIVO } })

export const pedirAclaracion = (idRegistro: string, PREGUNTA: string) =>
  api(`/care-records/${idRegistro}/clarifications`, { method: 'POST', body: { PREGUNTA } })

export interface AclaracionApi {
  ID_ACLARACION: string
  TITULO: string
  PREGUNTA: string
  RESPUESTA: string | null
}
export const listarAclaraciones = (signal?: AbortSignal) => api<AclaracionApi[]>('/clarifications', { signal })
export const responderAclaracion = (id: string, RESPUESTA: string) =>
  api(`/clarifications/${id}/answer`, { method: 'PUT', body: { RESPUESTA } })

export interface ColasApi {
  LIQUIDACION: { ACTIVA: boolean; EN_ESPERA: number; LISTOS: number; POR_DISPUTA: number; POR_IA: number; POR_REVISION: number }
  RIESGO: { ALERTAS: number; ULTIMO_CALCULO: string | null }
  AVISOS: { TOTAL: number; ULTIMO: string | null }
}
export const estadoColas = (signal?: AbortSignal) => api<ColasApi>('/queues', { signal })
