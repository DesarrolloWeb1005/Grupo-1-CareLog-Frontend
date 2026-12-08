import type { Rol } from '../config/navegacion'

export interface UsuarioSesion {
  iniciales: string
  nombre: string
  detalle: string
  correo: string
  telefono: string
}

/** Usuarios de ejemplo (de la plantilla). Steve: se reemplazan por `GET /usuarios/me`. */
export const USUARIOS: Record<Rol, UsuarioSesion> = {
  familia: { iniciales: 'RD', nombre: 'Rebecca Davis', detalle: 'Familia', correo: 'rebecca@ejemplo.com', telefono: '+504 9999-1042' },
  cuidador: { iniciales: 'KR', nombre: 'Karla Reyes', detalle: 'Auxiliar', correo: 'karla@ejemplo.com', telefono: '+504 9999-2210' },
  agencia: { iniciales: 'MP', nombre: 'Marco Pineda', detalle: 'Agencia Norte', correo: 'marco@agencianorte.com', telefono: '+504 9999-3300' },
}
