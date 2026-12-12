import type { EstadoTurno } from '../lib/estados'

export type TipoPendiente = 'audit' | 'disp' | 'risk'

export interface Pendiente {
  tipo: TipoPendiente
  icono: string
  tono: 'bad' | 'warn'
  id: string
  titulo: string
  quien: string
  monto: number
  hace: string
  riesgo?: number
  nota?: string
  ia?: [string, 'ok' | 'bad' | 'warn' | 'neu', string][]
  motivoDisputa?: string
  descripcionDisputa?: string
  aclaracion?: string
}

export const TIPOS_PENDIENTE: Record<'all' | TipoPendiente, [string, string]> = {
  all: ['Bandeja', 'inbox'],
  audit: ['Auditorías', 'shield'],
  disp: ['Disputas', 'scale'],
  risk: ['Riesgo', 'alert'],
}

export const PENDIENTES: Pendiente[] = [
  { tipo: 'risk', icono: 'alert', tono: 'bad', id: 'SH-1043', titulo: 'Alerta de riesgo', riesgo: 81, quien: 'Luis Ortega', monto: 660, hace: 'mañana' },
  { tipo: 'audit', icono: 'shield', tono: 'bad', id: 'SH-1055', titulo: 'Caída reportada', quien: 'Ana Martínez', monto: 700, hace: '3 h', nota: 'Resbaló en el baño, no se golpeó la cabeza, está estable.', ia: [['alert', 'bad', 'Caída · ALTO'], ['pill', 'neu', 'Sin medicina requerida'], ['heart', 'neu', 'Signos vitales: no registrados'], ['smile', 'warn', 'Ánimo 5/10']] },
  { tipo: 'disp', icono: 'scale', tono: 'warn', id: 'SH-1048', titulo: 'Terminó 1 h antes', quien: 'Familia Paz', monto: 600, hace: '5 h' },
  { tipo: 'disp', icono: 'scale', tono: 'warn', id: 'SH-1033', titulo: 'Tareas incompletas', quien: 'Familia Mejía', monto: 540, hace: '2 d' },
  { tipo: 'audit', icono: 'pill', tono: 'warn', id: 'SH-1039', titulo: 'Sin medicina', quien: 'Karla Reyes', monto: 600, hace: '1 d', nota: 'Ayudé con el baño, comió bien, caminamos 10 minutos.', ia: [['pill', 'bad', 'Medicina: no registrada'], ['heart', 'neu', 'Signos vitales: no registrados'], ['check', 'ok', 'Sin riesgos'], ['smile', 'ok', 'Ánimo 8/10']] },
  { tipo: 'audit', icono: 'pin', tono: 'warn', id: 'SH-1061', titulo: 'Llegada a 240 m', quien: 'Pedro Lara', monto: 900, hace: '6 h', nota: 'Estaba en casa de su hija, a dos cuadras.', ia: [['pin', 'bad', 'Llegada a 240 m'], ['qr', 'bad', 'Sin QR'], ['heart', 'neu', 'Signos vitales: no registrados'], ['smile', 'neu', 'Ánimo 7/10']] },
]

export const FACTORES_RIESGO: [string, string, number][] = [
  ['clock', 'Hora temprana', 25],
  ['pin', '11 km', 21],
  ['user', 'Historial', 18],
  ['x', '2 cancelaciones', 17],
]
export const RESERVAS = [
  { iniciales: 'PL', nombre: 'Pedro', km: '3 km' },
  { iniciales: 'AM', nombre: 'Ana', km: '8 km' },
]

export const EVIDENCIA_DISPUTA: [string, 'ok' | 'warn' | 'neu' | 'bad', string, string][] = [
  ['pin', 'ok', 'Llegada 07:02', '22 m'],
  ['clock', 'warn', 'Salida 08:58', 'debía 10:00'],
  ['pen', 'neu', '“Paciente con dolor”', ''],
  ['scale', 'bad', 'Familia disputa', ''],
]

export interface TurnoVivo {
  id: string
  paciente: string
  cuidador: string
  hora: string
  estado: EstadoTurno
  icono: string
  riesgo: number
}
export const EN_VIVO: TurnoVivo[] = [
  { id: 'SH-1042', paciente: 'Sra. Davis', cuidador: 'Karla Reyes', hora: '09:00', estado: 'IN_PROGRESS', icono: 'heart', riesgo: 22 },
  { id: 'SH-1056', paciente: 'Sra. Paz', cuidador: 'Luis Ortega', hora: '10:00', estado: 'CLAIMED', icono: 'activity', riesgo: 78 },
  { id: 'SH-1059', paciente: 'Sr. Bonilla', cuidador: 'Diana Soto', hora: '11:00', estado: 'IN_PROGRESS', icono: 'cross', riesgo: 34 },
  { id: 'SH-1057', paciente: 'Sr. Ilić', cuidador: '—', hora: '14:00', estado: 'PUBLISHED', icono: 'moon', riesgo: 58 },
  { id: 'SH-1055', paciente: 'Sr. Mejía', cuidador: 'Ana Martínez', hora: '08:00', estado: 'COMPLETED', icono: 'cross', riesgo: 15 },
  { id: 'SH-1058', paciente: 'Sra. Calix', cuidador: 'Pedro Lara', hora: '07:00', estado: 'SETTLED', icono: 'heart', riesgo: 10 },
]

export const RESUMEN_HOY: [string, number, string][] = [
  ['send', 4, 'Publicado'],
  ['user', 13, 'Asignado'],
  ['pin', 12, 'En curso'],
  ['check', 6, 'Completado'],
  ['dollar', 3, 'Pagado'],
]
export const COLORES_RESUMEN = ['var(--line-2)', 'var(--acc-2)', 'var(--acc)', 'var(--pri-text)', 'var(--text)']
