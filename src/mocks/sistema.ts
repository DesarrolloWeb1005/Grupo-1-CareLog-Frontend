export interface MiembroEquipo {
  id: string
  iniciales: string
  nombre: string
  rol: string
  certificaciones: number
  puntualidad: number
  aviso?: 'vence' | 'riesgo'
  certs: { id: string; nombre: string; estado: 'verificada' | 'por_vencer' | 'pendiente'; detalle: string }[]
}

export const EQUIPO: MiembroEquipo[] = [
  { id: 'kr', iniciales: 'KR', nombre: 'Karla Reyes', rol: 'Auxiliar', certificaciones: 2, puntualidad: 98, aviso: 'vence', certs: [{ id: 'kr1', nombre: 'RCP / BLS', estado: 'verificada', detalle: 'vence mar 2027' }, { id: 'kr2', nombre: 'Primeros auxilios', estado: 'por_vencer', detalle: 'vence en 24 días' }] },
  { id: 'am', iniciales: 'AM', nombre: 'Ana Martínez', rol: 'Enfermera', certificaciones: 2, puntualidad: 100, certs: [{ id: 'am1', nombre: 'RCP / BLS', estado: 'verificada', detalle: 'vence ago 2027' }, { id: 'am2', nombre: 'Heridas', estado: 'verificada', detalle: 'vence ene 2028' }] },
  { id: 'lo', iniciales: 'LO', nombre: 'Luis Ortega', rol: 'Fisioterapeuta', certificaciones: 1, puntualidad: 82, aviso: 'riesgo', certs: [{ id: 'lo1', nombre: 'Traslado', estado: 'pendiente', detalle: 'subida hace 2 días' }] },
  { id: 'ds', iniciales: 'DS', nombre: 'Diana Soto', rol: 'Auxiliar', certificaciones: 2, puntualidad: 100, certs: [{ id: 'ds1', nombre: 'RCP / BLS', estado: 'verificada', detalle: 'vence jun 2027' }, { id: 'ds2', nombre: 'Medicamentos', estado: 'verificada', detalle: 'vence nov 2027' }] },
  { id: 'pl', iniciales: 'PL', nombre: 'Pedro Lara', rol: 'Auxiliar', certificaciones: 1, puntualidad: 92, certs: [{ id: 'pl1', nombre: 'RCP / BLS', estado: 'verificada', detalle: 'vence mar 2027' }] },
]

export interface LineaAsiento {
  cuenta: string
  debito: number
  credito: number
}
export interface Asiento {
  id: string
  tipo: string
  turno: string
  icono: string
  fecha: string
  tono: 'ok' | 'bad'
  lineas: LineaAsiento[]
}

export const ASIENTOS: Asiento[] = [
  {
    id: 'TX-9024',
    tipo: 'ESCROW_HOLD',
    turno: 'SH-1042',
    icono: 'lock',
    fecha: '2026-12-07',
    tono: 'ok',
    lineas: [
      { cuenta: 'client_funding', debito: 700, credito: 0 },
      { cuenta: 'escrow_hold', debito: 0, credito: 700 },
    ],
  },
  {
    id: 'TX-9017',
    tipo: 'SETTLEMENT',
    turno: 'SH-1031',
    icono: 'check',
    fecha: '2026-12-04',
    tono: 'ok',
    lineas: [
      { cuenta: 'escrow_hold', debito: 900, credito: 0 },
      { cuenta: 'caregiver_payable', debito: 0, credito: 810 },
      { cuenta: 'platform_revenue', debito: 0, credito: 90 },
    ],
  },
  {
    id: 'TX-9020',
    tipo: 'PENALTY',
    turno: 'SH-1028',
    icono: 'x',
    fecha: '2026-12-01',
    tono: 'bad',
    lineas: [
      { cuenta: 'client_funding', debito: 44, credito: 0 },
      { cuenta: 'caregiver_payable', debito: 0, credito: 39.6 },
      { cuenta: 'platform_revenue', debito: 0, credito: 4.4 },
    ],
  },
]

export interface Cola {
  nombre: string
  icono: string
  espera: number
  activos: number
  fallidos: number
}
export const COLAS: Cola[] = [
  { nombre: 'shift-check-out', icono: 'list', espera: 2, activos: 1, fallidos: 1 },
  { nombre: 'escrow-settlement', icono: 'clock', espera: 0, activos: 0, fallidos: 0 },
  { nombre: 'risk-scoring', icono: 'gauge', espera: 0, activos: 0, fallidos: 0 },
  { nombre: 'notifications', icono: 'bell', espera: 5, activos: 2, fallidos: 0 },
]

export interface Trabajo {
  id: string
  icono: string
  tono: 'ok' | 'warn' | 'bad'
  titulo: string
  detalle: string
  fallido?: boolean
}
export const TRABAJOS: Trabajo[] = [
  { id: '88412', icono: 'activity', tono: 'ok', titulo: '#88412 · SH-1042', detalle: 'en curso' },
  { id: '88409', icono: 'shield', tono: 'warn', titulo: '#88409 · SH-1039', detalle: 'a auditoría · 3.1 s' },
  { id: '88397', icono: 'x', tono: 'bad', titulo: '#88397 · SH-1033', detalle: 'LLM sin respuesta', fallido: true },
  { id: '55120', icono: 'check', tono: 'ok', titulo: '#55120 · cron', detalle: '14 pagos liberados' },
]

export const REGLAS: [string, string, string, 'ok' | 'warn'][] = [
  ['pin', '100 m', 'geocerca', 'ok'],
  ['clock', '±15 min', 'ventana de llegada', 'ok'],
  ['scale', '24 h', 'ventana de disputa', 'ok'],
  ['dollar', '10 %', 'comisión', 'ok'],
  ['alert', '75', 'umbral de riesgo', 'warn'],
]
