/** Roles y navegación del dock, tomados de la plantilla (ROLES / NAV). */
export type Rol = 'familia' | 'cuidador' | 'agencia'

export const ROLES: Record<Rol, { etiqueta: string; icono: string }> = {
  familia: { etiqueta: 'Familia', icono: 'users' },
  cuidador: { etiqueta: 'Cuidador', icono: 'award' },
  agencia: { etiqueta: 'Agencia', icono: 'gauge' },
}

export interface EntradaNav {
  ruta: string
  etiqueta: string
  icono: string
  /** Clave del contador que se muestra como insignia (ver `useContadores`). */
  contador?: 'pendientes'
}
export interface GrupoNav {
  grupo: string
  icono: string
  items: EntradaNav[]
}
export type ItemNav = EntradaNav | GrupoNav

export const esGrupo = (i: ItemNav): i is GrupoNav => 'grupo' in i

export const NAV: Record<Rol, ItemNav[]> = {
  familia: [
    { ruta: '/familia/inicio', etiqueta: 'Inicio', icono: 'home' },
    { ruta: '/familia/nuevo-turno', etiqueta: 'Nuevo turno', icono: 'plus' },
    { ruta: '/familia/turnos', etiqueta: 'Turnos', icono: 'cal' },
    { ruta: '/familia/cuidadores', etiqueta: 'Cuidadores', icono: 'users' },
    { ruta: '/familia/pagos', etiqueta: 'Pagos', icono: 'wallet' },
  ],
  cuidador: [
    { ruta: '/cuidador/hoy', etiqueta: 'Hoy', icono: 'home' },
    { ruta: '/cuidador/buscar', etiqueta: 'Buscar turnos', icono: 'search' },
    { ruta: '/cuidador/agenda', etiqueta: 'Agenda', icono: 'cal' },
    { ruta: '/cuidador/en-curso', etiqueta: 'Turno en curso', icono: 'activity' },
    {
      grupo: 'Mi cuenta',
      icono: 'user',
      items: [
        { ruta: '/cuidador/ganancias', etiqueta: 'Ganancias', icono: 'wallet' },
        { ruta: '/cuidador/certificaciones', etiqueta: 'Certificaciones', icono: 'award' },
      ],
    },
  ],
  agencia: [
    { ruta: '/agencia/panel', etiqueta: 'Panel', icono: 'gauge' },
    { ruta: '/agencia/pendientes', etiqueta: 'Pendientes', icono: 'inbox', contador: 'pendientes' },
    { ruta: '/agencia/en-vivo', etiqueta: 'En vivo', icono: 'activity' },
    { ruta: '/agencia/equipo', etiqueta: 'Equipo', icono: 'users' },
    {
      grupo: 'Sistema',
      icono: 'cpu',
      items: [
        { ruta: '/agencia/libro-mayor', etiqueta: 'Libro mayor', icono: 'book' },
        { ruta: '/agencia/colas', etiqueta: 'Colas', icono: 'cpu' },
        { ruta: '/agencia/ajustes', etiqueta: 'Ajustes', icono: 'settings' },
      ],
    },
  ],
}

/** Pantalla inicial de cada rol. */
export const INICIO_POR_ROL: Record<Rol, string> = {
  familia: '/familia/inicio',
  cuidador: '/cuidador/hoy',
  agencia: '/agencia/panel',
}

export function rolDeRuta(ruta: string): Rol | null {
  if (ruta.startsWith('/familia')) return 'familia'
  if (ruta.startsWith('/cuidador')) return 'cuidador'
  if (ruta.startsWith('/agencia')) return 'agencia'
  return null
}
