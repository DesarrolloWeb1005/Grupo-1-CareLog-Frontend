import { API_BASE_URL } from '../config/api'
import { ErrorApi } from '../lib/errores'
import { fijarSesion, obtenerSesion, type Sesion } from './sesion'

type Opciones = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
  publico?: boolean
  signal?: AbortSignal
}

export function exigirSesionVigente(sesion: Sesion | null) {
  if (!sesion || sesion !== obtenerSesion()) {
    throw new ErrorApi(401, 'La sesión cambió. Vuelve a iniciar la acción.')
  }
}

export async function api<T>(ruta: string, opciones: Opciones = {}): Promise<T> {
  const sesion = opciones.publico ? null : obtenerSesion()
  if (sesion && sesion.expira <= Date.now()) {
    fijarSesion(null)
    throw new ErrorApi(401, 'La sesión expiró. Inicia sesión de nuevo.')
  }
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (sesion) headers.Authorization = `Bearer ${sesion.token}`
  if (opciones.body !== undefined) headers['Content-Type'] = 'application/json'
  const respuesta = await fetch(API_BASE_URL + ruta, {
    method: opciones.method ?? 'GET',
    headers,
    body: opciones.body === undefined ? undefined : JSON.stringify(opciones.body),
    signal: opciones.signal,
  }).catch((error: unknown) => {
    if (opciones.signal?.aborted) throw error
    throw new ErrorApi(0, 'No se pudo conectar con CareLog. Intenta de nuevo.')
  })
  const datos: unknown = await respuesta.json().catch(() => undefined)
  if (sesion) exigirSesionVigente(sesion)
  if (!respuesta.ok) {
    if (respuesta.status === 401 && sesion && obtenerSesion()?.token === sesion.token) fijarSesion(null)
    const mensaje = (datos as { message?: string | string[] } | undefined)?.message
    const detalles = Array.isArray(mensaje) ? mensaje : typeof mensaje === 'string' ? [mensaje] : []
    const defecto = respuesta.status === 403 ? 'No tienes permiso para esta acción.'
      : respuesta.status === 409 ? 'El estado cambió. Revisa los datos e intenta de nuevo.'
      : 'No se pudo completar la solicitud.'
    throw new ErrorApi(respuesta.status, detalles.join(' ') || defecto, detalles)
  }
  return datos as T
}
