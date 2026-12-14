import { api } from './api'
import type { UsuarioApi } from './sesion'

export function autenticar(CORREO: string, password: string) {
  return api<{ access_token: string; expires_in: number; user: UsuarioApi }>('/auth/login', {
    method: 'POST', publico: true, body: { CORREO, password },
  })
}

export function registrar(datos: {
  CORREO: string; password: string; ROL: 'CLIENTE' | 'CUIDADOR'
  PRIMER_NOMBRE: string; PRIMER_APELLIDO: string
  TOKEN_INVITACION?: string
}) {
  return api<UsuarioApi>('/auth/register', { method: 'POST', publico: true, body: datos })
}
