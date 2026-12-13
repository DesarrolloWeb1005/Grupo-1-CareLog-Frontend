import { ROLES, type Rol } from '../config/navegacion'
import type { UsuarioSesion } from '../mocks/usuarios'
import { inicialesDe } from './perfil'

export const ROLES_API = { CLIENTE: 'familia', CUIDADOR: 'cuidador', COORDINADOR_AGENCIA: 'agencia' } as const
export interface UsuarioApi {
  ID_USER: string
  ROL: keyof typeof ROLES_API
  CORREO: string
  PRIMER_NOMBRE: string
  SEGUNDO_NOMBRE?: string | null
  PRIMER_APELLIDO: string
  SEGUNDO_APELLIDO?: string | null
  TELEFONO?: string | null
}

export interface Sesion {
  rol: Rol
  usuario: UsuarioSesion & { id: string }
  token: string
  expira: number
}

const CLAVE = 'carelog.sesion.jwt'
const listeners = new Set<() => void>()

function leerSesion(): Sesion | null {
  try {
    const valor = localStorage.getItem(CLAVE)
    if (!valor) return null
    const sesion = JSON.parse(valor) as Sesion
    return Number.isFinite(sesion.expira) && sesion.expira > Date.now()
      && typeof sesion.token === 'string' && Boolean(sesion.token)
      && typeof sesion.usuario?.id === 'string' && Boolean(sesion.usuario.id)
      && Object.hasOwn(ROLES, sesion.rol) ? sesion : null
  } catch {
    return null
  }
}

let actual = leerSesion()
export const obtenerSesion = () => actual

export function escucharSesion(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export function sincronizarSesion() {
  function recibirCambio(evento: StorageEvent) {
    if (evento.key !== CLAVE && evento.key !== null) return
    const nueva = leerSesion()
    if (nueva?.token === actual?.token) return
    actual = nueva
    listeners.forEach(listener => listener())
  }

  window.addEventListener('storage', recibirCambio)
  return () => window.removeEventListener('storage', recibirCambio)
}

export function fijarSesion(sesion: Sesion | null) {
  actual = sesion
  try {
    if (sesion) localStorage.setItem(CLAVE, JSON.stringify(sesion))
    else localStorage.removeItem(CLAVE)
  } catch {
    // La sesión puede seguir en memoria si el navegador bloquea el almacenamiento.
  }
  listeners.forEach(listener => listener())
}

export function datosUsuario(user: UsuarioApi): Sesion['usuario'] {
  const nombre = [user.PRIMER_NOMBRE, user.SEGUNDO_NOMBRE, user.PRIMER_APELLIDO, user.SEGUNDO_APELLIDO]
    .filter(Boolean).join(' ')
  return {
    id: user.ID_USER, nombre, correo: user.CORREO, telefono: user.TELEFONO ?? '',
    detalle: ROLES[ROLES_API[user.ROL]].etiqueta, iniciales: inicialesDe(nombre),
  }
}
