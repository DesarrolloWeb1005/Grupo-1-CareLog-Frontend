export interface Oferta {
  id: string
  tipo: string
  icono: string
  paciente: string
  fecha: string
  horario: string
  horas: number
  tarifa: number
  bono: number
  lat: number
  lng: number
  certificaciones: string[]
  tareas: string[]
  /** Choca con un turno que ya tiene el cuidador. */
  conflicto?: boolean
}

export const MIS_CERTIFICACIONES = ['RCP / BLS', 'Medicamentos']
/** Posición simulada del cuidador: 15°33'45.8"N 88°01'23.4"W (zona de San Pedro Sula). */
export const MI_UBICACION = {
  lat: 15.562722,
  lng: -88.023167,
}

/** Domicilio ficticio a ~40 m de la posición simulada, para probar check-in y check-out. */
export const DOMICILIO_TURNO_DEMO = {
  lat: 15.56308,
  lng: -88.02305,
}

export const OFERTAS: Oferta[] = [
  {
    id: 'SH-1052',
    tipo: 'Adulto mayor',
    icono: 'heart',
    paciente: 'Sra. Calix',
    fecha: 'mar 8',
    horario: '08:00–12:00',
    horas: 4,
    tarifa: 150,
    bono: 100,
    lat: 15.56720,
    lng: -88.02610,
    certificaciones: ['RCP / BLS', 'Medicamentos'],
    tareas: ['bath', 'food', 'pill', 'walk'],
  },
  {
    id: 'SH-1047',
    tipo: 'Nocturno',
    icono: 'moon',
    paciente: 'Sr. Ilić',
    fecha: 'vie 11',
    horario: '21:00–05:00',
    horas: 8,
    tarifa: 180,
    bono: 250,
    lat: 15.55890,
    lng: -88.01880,
    certificaciones: ['RCP / BLS'],
    tareas: ['bath', 'pill'],
  },
  {
    id: 'SH-1053',
    tipo: 'Post-quirúrgico',
    icono: 'cross',
    paciente: 'Sr. Bonilla',
    fecha: 'hoy',
    horario: '11:00–15:00',
    horas: 4,
    tarifa: 200,
    bono: 0,
    lat: 15.56950,
    lng: -88.01650,
    certificaciones: ['RCP / BLS'],
    tareas: ['pill', 'walk'],
    conflicto: true,
  },
  {
    id: 'SH-1054',
    tipo: 'Traslado',
    icono: 'walk',
    paciente: 'Sra. Paz',
    fecha: 'mié 9',
    horario: '15:00–18:00',
    horas: 3,
    tarifa: 180,
    bono: 0,
    lat: 15.57420,
    lng: -88.03020,
    certificaciones: ['Traslado'],
    tareas: ['walk'],
  },
]

export interface Asignado {
  id: string
  diaSemana: string
  dia: string
  horario: string
  paciente: string
  icono: string
  /** Horas que faltan para empezar: más de 24 = se puede soltar sin costo. */
  horasRestantes: number
  soltado?: boolean
}

export const ASIGNADOS: Asignado[] = [
  { id: 'SH-1048', diaSemana: 'jue', dia: '10', horario: '14:00–18:00', paciente: 'Sra. Davis', icono: 'heart', horasRestantes: 72 },
  { id: 'SH-1051', diaSemana: 'sáb', dia: '12', horario: '08:00–12:00', paciente: 'Sr. Ilić', icono: 'activity', horasRestantes: 20 },
]

export interface BloqueAgenda {
  turnoId: string
  hora: string
  paciente: string
  icono: string
  enCurso?: boolean
}
export interface DiaAgenda {
  diaSemana: string
  numero: string
  hoy?: boolean
  bloques: BloqueAgenda[]
}

export const SEMANA: DiaAgenda[] = [
  { diaSemana: 'lun', numero: '7', hoy: true, bloques: [{ turnoId: 'SH-1042', hora: '09:00', paciente: 'Sra. Davis', icono: 'heart', enCurso: true }] },
  { diaSemana: 'mar', numero: '8', bloques: [] },
  { diaSemana: 'mié', numero: '9', bloques: [] },
  { diaSemana: 'jue', numero: '10', bloques: [{ turnoId: 'SH-1048', hora: '14:00', paciente: 'Sra. Davis', icono: 'heart' }] },
  { diaSemana: 'vie', numero: '11', bloques: [] },
  { diaSemana: 'sáb', numero: '12', bloques: [{ turnoId: 'SH-1051', hora: '08:00', paciente: 'Sr. Ilić', icono: 'activity' }] },
  { diaSemana: 'dom', numero: '13', bloques: [] },
]
