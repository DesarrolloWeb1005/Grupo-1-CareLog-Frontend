import { api } from './api'

export function verificarCertificacion(id: string) {
  return api<{ ID_CUIDADOR_CERT: string; VERIFICADA: boolean }>(`/certifications/${id}/verification`, { method: 'PUT' })
}

export function reintentarTrabajo(id: string) {
  return api<{ trabajoId: string; registroId: string; estado: 'EN_COLA' }>(`/care-records/ai-jobs/${id}/retry`, { method: 'POST' })
}
