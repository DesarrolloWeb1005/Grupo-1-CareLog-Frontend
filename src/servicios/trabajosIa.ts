import { api } from './api'

export type EstadoTrabajo = 'EN_COLA' | 'PROCESANDO' | 'COMPLETADO' | 'FALLIDO'

type TrabajoIa = {
  ID_TRABAJO: string
  ID_REGISTRO: string
  ESTADO: EstadoTrabajo
  INTENTOS: number
}

export function listarTrabajosIa(signal?: AbortSignal) {
  return api<{ trabajos: TrabajoIa[]; procesamientoAutomatico: boolean }>('/care-records/ai-jobs', { signal })
}

export function reintentarTrabajo(id: string) {
  return api<{ trabajoId: string; registroId: string; estado: 'EN_COLA' }>(`/care-records/ai-jobs/${id}/retry`, { method: 'POST' })
}
