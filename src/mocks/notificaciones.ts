import { dinero } from '../lib/pagos'
export interface Notificacion {
  id: string
  icono: string
  titulo: string
  detalle: string
  hace: string
  leida: boolean
}

/** Steve: se reemplazan por `GET /notifications` y `PUT /notifications/:id/read`. */
export const NOTIFICACIONES: Notificacion[] = [
  { id: 'n1', icono: 'pin', titulo: 'Karla llegó al domicilio', detalle: 'SH-1042 · 09:04 · a 38 m', hace: 'hace 2 h', leida: false },
  { id: 'n2', icono: 'pill', titulo: 'Medicina pendiente', detalle: 'SH-1042 · 12:30', hace: 'hace 40 min', leida: false },
  { id: 'n3', icono: 'lock', titulo: 'Pago en revisión', detalle: 'SH-1039 · falta registrar la medicina', hace: 'ayer', leida: false },
  { id: 'n4', icono: 'check', titulo: 'Turno pagado', detalle: `SH-1031 · ${dinero(810)}`, hace: 'mar', leida: true },
]
