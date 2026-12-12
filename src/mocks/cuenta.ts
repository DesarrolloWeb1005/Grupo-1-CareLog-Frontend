import { dinero } from '../lib/pagos'
export interface Movimiento {
  id: string
  icono: string
  tono: 'ok' | 'neu' | 'warn'
  titulo: string
  detalle: string
  monto: string
  /** Turno completado que aún puede disputarse (dentro de las 24 h previas a la liquidación). */
  disputable?: { restante: string }
}

export const MOVIMIENTOS_CUIDADOR: Movimiento[] = [
  { id: 'SH-1042', icono: 'heart', tono: 'neu', titulo: 'SH-1042', detalle: 'hoy · retenido', monto: dinero(630) },
  { id: 'SH-1039', icono: 'pill', tono: 'warn', titulo: 'SH-1039', detalle: 'sáb · revisión', monto: dinero(540), disputable: { restante: '23 h 12 min' } },
  { id: 'SH-1031', icono: 'check', tono: 'ok', titulo: 'SH-1031', detalle: 'jue · liberado', monto: dinero(810) },
  { id: 'retiro', icono: 'upload', tono: 'neu', titulo: 'Retiro', detalle: 'mié · banco', monto: `−${dinero(640)}` },
]

export const SEMANA_GANANCIAS: [string, number][] = [
  ['Lun', 630],
  ['Mar', 0],
  ['Mié', 0],
  ['Jue', 810],
  ['Vie', 1521],
  ['Sáb', 540],
  ['Dom', 360],
]

export interface Certificacion {
  id: string
  nombre: string
  detalle: string
  estado: 'verificada' | 'por_vencer' | 'pendiente' | 'rechazada' | 'sin_cargar'
}

export const CERTIFICACIONES_CUIDADOR: Certificacion[] = [
  { id: 'rcp', nombre: 'RCP / BLS', detalle: 'vence mar 2027', estado: 'verificada' },
  { id: 'med', nombre: 'Medicamentos', detalle: 'vence nov 2027', estado: 'verificada' },
  { id: 'pa', nombre: 'Primeros auxilios', detalle: 'vence en 24 días', estado: 'por_vencer' },
  { id: 'her', nombre: 'Heridas', detalle: 'en revisión de la agencia', estado: 'pendiente' },
  { id: 'tra', nombre: 'Traslado', detalle: '—', estado: 'sin_cargar' },
]

export const TIPOS_INCIDENTE: [string, string, string][] = [
  ['fall', 'walk', 'Caída'],
  ['health', 'heart', 'Salud'],
  ['med', 'pill', 'Medicina'],
  ['safe', 'door', 'Seguridad'],
  ['behav', 'users', 'Conducta'],
  ['other', 'more', 'Otro'],
]
