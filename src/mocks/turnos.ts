import type { EstadoTurno } from '../lib/estados'

export interface Cuidador {
  id: string
  nombre: string
  iniciales: string
  rol: string
  certificaciones: string[]
  turnos: number
  puntualidad: string
}

export type Pestana = 'next' | 'act' | 'past'

export interface TareaTurno {
  descripcion: string
  obligatoria: boolean
  completada?: boolean
}

export interface Turno {
  id: string
  tipo: string
  icono: string
  para: string
  diaSemana: string
  dia: string
  mes: string
  inicio: string
  fin: string
  horas: number
  tarifa: number
  bono: number
  estado: EstadoTurno
  cuidadorId: string | null
  pestana: Pestana
  /** Pago en revisión por falta de registro de medicina. */
  auditoria?: boolean
  inicioISO?: string
  finISO?: string
  tareas?: TareaTurno[]
  certificaciones?: string[]
  enDisputa?: boolean
}

export const CATEGORIAS: [string, string][] = [
  ['Adulto mayor', 'heart'],
  ['Enfermería', 'cross'],
  ['Fisioterapia', 'activity'],
  ['Nocturno', 'moon'],
]

export const TARIFA_POR_TIPO: Record<string, number> = {
  'Adulto mayor': 150,
  Enfermería: 200,
  Fisioterapia: 220,
  Nocturno: 180,
}

export const TAREAS: Record<string, [string, string]> = {
  bath: ['bath', 'Baño'],
  food: ['food', 'Comida'],
  pill: ['pill', 'Medicina'],
  walk: ['walk', 'Caminar'],
}

export const CERTIFICACIONES = ['RCP / BLS', 'Medicamentos', 'Traslado']

/** Hora en que se alcanzó cada paso del turno en curso (línea de tiempo). */
export const HORAS_ESTADO = {
  DRAFT: '1 dic',
  PUBLISHED: '1 dic',
  CLAIMED: '1 dic 14:40',
  IN_PROGRESS: '09:04',
  COMPLETED: '13:02',
  SETTLED: 'mar 13:02',
}

export const CUIDADORES: Cuidador[] = [
  { id: 'kr', nombre: 'Karla Reyes', iniciales: 'KR', rol: 'Auxiliar', certificaciones: ['RCP / BLS', 'Medicamentos'], turnos: 6, puntualidad: '6/6' },
  { id: 'am', nombre: 'Ana Martínez', iniciales: 'AM', rol: 'Enfermera', certificaciones: ['RCP / BLS', 'Heridas'], turnos: 3, puntualidad: '3/3' },
  { id: 'lo', nombre: 'Luis Ortega', iniciales: 'LO', rol: 'Fisioterapeuta', certificaciones: ['Traslado'], turnos: 2, puntualidad: '1/2' },
]

export const TURNOS: Turno[] = [
  { id: 'SH-1042', tipo: 'Adulto mayor', icono: 'heart', para: 'Mamá', diaSemana: 'lun', dia: '7', mes: 'dic', inicio: '09:00', fin: '13:00', horas: 4, tarifa: 150, bono: 100, estado: 'IN_PROGRESS', cuidadorId: 'kr', pestana: 'act' },
  { id: 'SH-1043', tipo: 'Fisioterapia', icono: 'activity', para: 'Papá', diaSemana: 'mar', dia: '8', mes: 'dic', inicio: '07:00', fin: '10:00', horas: 3, tarifa: 220, bono: 0, estado: 'CLAIMED', cuidadorId: 'lo', pestana: 'next' },
  { id: 'SH-1047', tipo: 'Nocturno', icono: 'moon', para: 'Papá', diaSemana: 'vie', dia: '11', mes: 'dic', inicio: '21:00', fin: '05:00', horas: 8, tarifa: 180, bono: 250, estado: 'PUBLISHED', cuidadorId: null, pestana: 'next' },
  { id: 'SH-1050', tipo: 'Adulto mayor', icono: 'heart', para: 'Mamá', diaSemana: 'lun', dia: '14', mes: 'dic', inicio: '09:00', fin: '13:00', horas: 4, tarifa: 150, bono: 0, estado: 'DRAFT', cuidadorId: null, pestana: 'next' },
  { id: 'SH-1039', tipo: 'Adulto mayor', icono: 'heart', para: 'Mamá', diaSemana: 'sáb', dia: '5', mes: 'dic', inicio: '14:00', fin: '18:00', horas: 4, tarifa: 150, bono: 0, estado: 'COMPLETED', cuidadorId: 'kr', pestana: 'act', auditoria: true },
  { id: 'SH-1031', tipo: 'Enfermería', icono: 'cross', para: 'Mamá', diaSemana: 'jue', dia: '3', mes: 'dic', inicio: '08:00', fin: '12:00', horas: 4, tarifa: 200, bono: 100, estado: 'SETTLED', cuidadorId: 'am', pestana: 'past' },
  { id: 'SH-1028', tipo: 'Fisioterapia', icono: 'activity', para: 'Papá', diaSemana: 'lun', dia: '30', mes: 'nov', inicio: '07:00', fin: '09:00', horas: 2, tarifa: 220, bono: 0, estado: 'CANCELLED_WITH_PENALTY', cuidadorId: 'lo', pestana: 'past' },
  { id: 'SH-1044', tipo: 'Adulto mayor', icono: 'heart', para: 'Mamá', diaSemana: 'mié', dia: '9', mes: 'dic', inicio: '09:00', fin: '13:00', horas: 4, tarifa: 150, bono: 0, estado: 'COMPLETED', cuidadorId: 'kr', pestana: 'act', auditoria: false, finISO: '2026-12-09T19:00:00.000Z',},
]

export interface Movimiento {
  icono: string
  tono: 'ok' | 'neu' | 'bad'
  titulo: string
  detalle: string
  monto: number
}

export const MOVIMIENTOS: Movimiento[] = [
  { icono: 'check', tono: 'ok', titulo: 'Pagado a Ana', detalle: '4 dic · SH-1031', monto: 900 },
  { icono: 'lock', tono: 'neu', titulo: 'Retención', detalle: '7 dic · SH-1043', monto: 660 },
  { icono: 'lock', tono: 'neu', titulo: 'Retención', detalle: '1 dic · SH-1042', monto: 700 },
  { icono: 'x', tono: 'bad', titulo: 'Penalización', detalle: '1 dic · SH-1028', monto: 44 },
]