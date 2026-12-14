import { api } from './api'

export interface Persona {
  ID_PERSONA: string
  NOMBRE: string
  PARENTESCO: string
  NOTAS: string | null
  REQUIERE_MEDICACION: boolean
}

export const listarPersonas = (signal?: AbortSignal) => api<Persona[]>('/care-recipients', { signal })

export const agregarPersona = (datos: { NOMBRE: string; PARENTESCO: string; NOTAS?: string; REQUIERE_MEDICACION: boolean }) =>
  api<Persona>('/care-recipients', { method: 'POST', body: datos })

export const quitarPersona = (id: string) => api<void>(`/care-recipients/${id}`, { method: 'DELETE' })
