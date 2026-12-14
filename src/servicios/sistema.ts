import { ASIENTOS, COLAS, EQUIPO, REGLAS, TRABAJOS, type Asiento, type Cola, type MiembroEquipo, type Trabajo } from '../mocks/sistema'
import { api } from './api'

export function verificarCertificacion(id: string) {
  return api<{ ID_CUIDADOR_CERT: string; VERIFICADA: boolean }>(`/certifications/${id}/verification`, { method: 'PUT' })
}

export function reintentarTrabajo(id: string) {
  return api<{ trabajoId: string; registroId: string; estado: 'EN_COLA' }>(`/care-records/ai-jobs/${id}/retry`, { method: 'POST' })
}

const espera = <T>(valor: T, ms = 200) => new Promise<T>((r) => setTimeout(() => r(valor), ms))

let equipo: MiembroEquipo[] = EQUIPO.map((m) => ({ ...m, certs: m.certs.map((c) => ({ ...c })) }))
export const listarEquipo = () => espera([...equipo])
export const invitarCuidador = (_correo: string) => espera({ ok: true })

/** Aprobar o rechazar una certificación. El rechazo requiere motivo. */
export async function resolverCertificacionEjemplo(miembroId: string, certId: string, decision: 'aprobar' | 'rechazar', motivo?: string) {
  if (decision === 'rechazar' && !motivo?.trim()) throw new Error('El rechazo necesita un motivo')
  await espera(null)
  equipo = equipo.map((m) =>
    m.id !== miembroId ? m : { ...m, certs: m.certs.map((c) => (c.id === certId ? { ...c, estado: decision === 'aprobar' ? 'verificada' : 'pendiente', detalle: decision === 'aprobar' ? 'verificada hoy' : `rechazada: ${motivo}` } : c)) },
  )
}

export const listarAsientos = (): Promise<Asiento[]> => espera(ASIENTOS)

let colas: Cola[] = COLAS.map((c) => ({ ...c }))
let trabajos: Trabajo[] = TRABAJOS.map((t) => ({ ...t }))
export const obtenerColas = () => espera({ colas: [...colas], trabajos: [...trabajos], liberacion: { frecuencia: '1 h', liberados: 14, proxima: '09:00' } })

export async function reintentarTrabajoEjemplo(id: string) {
  await espera(null, 400)
  trabajos = trabajos.map((t) => (t.id === id ? { ...t, fallido: false, tono: 'ok', icono: 'activity', detalle: 'reintentado · en cola' } : t))
  colas = colas.map((c) => (c.nombre === 'shift-check-out' ? { ...c, fallidos: Math.max(0, c.fallidos - 1), espera: c.espera + 1 } : c))
}
export const ejecutarLiberacion = () => espera({ liberados: 3 })
export const obtenerReglas = () => REGLAS
