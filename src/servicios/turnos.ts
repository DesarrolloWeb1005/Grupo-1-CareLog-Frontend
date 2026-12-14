import {
  CUIDADORES,
  MOVIMIENTOS,
  TURNOS,
  type Cuidador,
  type Movimiento,
  type Turno,
  type TareaTurno,
} from '../mocks/turnos'
import { puedeLiberarPago } from '../lib/liberaciones'
import { calcularPago } from '../lib/pagos'
import { listarMetodosPago, type MetodoPago } from './metodosPago'
import { api } from './api'
import { obtenerSesion } from './sesion'
import { ErrorApi } from '../lib/errores'

const espera = <T>(valor: T, ms = 180) => new Promise<T>((r) => setTimeout(() => r(valor), ms))

export type TurnoFamilia = Turno & { direccion?: string }
let turnosDemo: TurnoFamilia[] = TURNOS.map((t) => ({ ...t }))
const turnosPorUsuario = new Map<string, TurnoFamilia[]>()

function uid() {
  const id = obtenerSesion()?.usuario.id
  if (!id) throw new ErrorApi(401, 'Inicia sesión para gestionar tus turnos.')
  return id
}

function leerTurnos(usuario: string) {
  const memoria = turnosPorUsuario.get(usuario)
  if (memoria) return memoria
  try {
    const filas: unknown = JSON.parse(localStorage.getItem(`carelog.turnos.${usuario}`) ?? '[]')
    return Array.isArray(filas) ? filas as TurnoFamilia[] : []
  } catch {
    return []
  }
}

function guardarTurno(usuario: string, turno: TurnoFamilia) {
  const previos = leerTurnos(usuario)
  const nuevo = previos.some(t => t.id === turno.id)
    ? previos.map(t => t.id === turno.id ? turno : t)
    : [turno, ...previos]
  turnosPorUsuario.set(usuario, nuevo)
  try { localStorage.setItem(`carelog.turnos.${usuario}`, JSON.stringify(nuevo)) } catch {
    // El turno sigue disponible en memoria si falla el almacenamiento del navegador.
  }
  return turno
}

export const esEjemplo = (id: string) => TURNOS.some(turno => turno.id === id)

export interface CertificacionApi {
  ID_CERTIFICACION: string
  NOMBRE: string
}

export interface PerfilFamiliaApi {
  DIRECCION: string
  LATITUD: string | number
  LONGITUD: string | number
  REQUIERE_MEDICACION: boolean
}

interface TurnoApi {
  ID_TURNO: string
  ID_CUIDADOR: string | null
  ESTADO: Turno['estado']
  FECHA_HORA_INICIO: string
  FECHA_HORA_FIN: string
  HORAS_ESTIMADAS: string | number
  TARIFA_BASE_HORA: string | number
  BONO_URGENCIA: string | number
  DIRECCION: string
}

const reloj = new Intl.DateTimeFormat('es-HN', {
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'America/Tegucigalpa',
})

function consolidar(base: TurnoFamilia, turno: TurnoApi): TurnoFamilia {
  return {
    ...base, id: turno.ID_TURNO, estado: turno.ESTADO, cuidadorId: turno.ID_CUIDADOR,
    pestana: ['CANCELLED_NO_FEE', 'CANCELLED_WITH_PENALTY', 'COMPLETED', 'SETTLED'].includes(turno.ESTADO)
      ? 'past' : turno.ESTADO === 'IN_PROGRESS' ? 'act' : 'next',
    inicioISO: turno.FECHA_HORA_INICIO, finISO: turno.FECHA_HORA_FIN,
    inicio: reloj.format(new Date(turno.FECHA_HORA_INICIO)), fin: reloj.format(new Date(turno.FECHA_HORA_FIN)),
    horas: Number(turno.HORAS_ESTIMADAS), tarifa: Number(turno.TARIFA_BASE_HORA),
    bono: Number(turno.BONO_URGENCIA), direccion: turno.DIRECCION,
  }
}

export interface NuevoTurno {
  tipo: string
  icono: string
  para: string
  diaSemana: string
  dia: string
  mes: string
  inicio: string
  horas: number
  tarifa: number
  bono: number
  inicioISO: string
  finISO: string
  tareas: TareaTurno[]
  certificaciones: CertificacionApi[]
  perfil: PerfilFamiliaApi
  requiereElevacion: boolean
}

// Las consultas de turnos usan los ejemplos y las respuestas guardadas de este navegador.
export async function listarTurnos() {
  return [...leerTurnos(uid()), ...turnosDemo]
}
export const obtenerTurno = async (id: string) => {
  const t = (await listarTurnos()).find((x) => x.id === id)
  if (!t) throw new Error('No encontramos ese turno')
  return espera({ ...t })
}
export const listarCuidadores = () => espera([...CUIDADORES])
export const obtenerCuidador = async (id: string): Promise<Cuidador> => {
  const c = CUIDADORES.find((x) => x.id === id)
  if (!c) throw new Error('No encontramos a ese cuidador')
  return espera(c)
}

export async function crearTurno(n: NuevoTurno): Promise<Turno> {
  const usuario = uid()
  const turno = await api<TurnoApi>('/shifts', {
    method: 'POST',
    body: {
      TITULO: n.tipo,
      FECHA_HORA_INICIO: n.inicioISO,
      FECHA_HORA_FIN: n.finISO,
      DIRECCION: n.perfil.DIRECCION,
      LATITUD: Number(n.perfil.LATITUD),
      LONGITUD: Number(n.perfil.LONGITUD),
      TARIFA_BASE_HORA: n.tarifa,
      BONO_URGENCIA: n.bono,
      REQUIERE_MEDICACION: n.perfil.REQUIERE_MEDICACION,
      REQUIERE_ELEVACION: n.requiereElevacion,
      IDS_CERTIFICACIONES: n.certificaciones.map(c => c.ID_CERTIFICACION),
      TAREAS: n.tareas.map(t => ({ DESCRIPCION: t.descripcion, OBLIGATORIA: t.obligatoria })),
    },
  })
  return guardarTurno(usuario, consolidar({
    id: turno.ID_TURNO,
    tipo: n.tipo,
    icono: n.icono,
    para: n.para,
    diaSemana: n.diaSemana,
    dia: n.dia,
    mes: n.mes,
    inicio: n.inicio,
    fin: '',
    horas: n.horas,
    tarifa: n.tarifa,
    bono: n.bono,
    inicioISO: n.inicioISO,
    finISO: n.finISO,
    tareas: n.tareas.map((t) => ({ ...t })),
    certificaciones: n.certificaciones.map(c => c.NOMBRE),
    estado: 'DRAFT',
    cuidadorId: null,
    pestana: 'next',
  }, turno))
}

function turnoPropio(usuario: string, id: string) {
  const turno = leerTurnos(usuario).find(t => t.id === id)
  if (!turno) throw new Error('Crea un turno con tu cuenta para realizar esta acción.')
  return turno
}

export async function publicarTurno(id: string) {
  const usuario = uid()
  const base = turnoPropio(usuario, id)
  const turno = await api<TurnoApi>('/shifts', { method: 'PUT', body: { ID_TURNO: id } })
  return guardarTurno(usuario, consolidar(base, turno))
}

export async function cancelarTurno(id: string, motivo: string) {
  const usuario = uid()
  const base = turnoPropio(usuario, id)
  const turno = await api<TurnoApi>('/shifts/cancel', { method: 'POST', body: { ID_TURNO: id, MOTIVO: motivo.trim() } })
  return guardarTurno(usuario, consolidar(base, turno))
}

export function abrirDisputa(id: string, motivo: string, descripcion: string) {
  turnoPropio(uid(), id)
  return api<{ ID_DISPUTA: string }>('/disputes', {
    method: 'POST',
    body: { ID_TURNO: id, MOTIVO: `${motivo}: ${descripcion.trim()}` },
  })
}

export async function generarQr(id: string, tipo: 'entrada' | 'salida') {
  const usuario = uid()
  const base = turnoPropio(usuario, id)
  const ruta = tipo === 'entrada' ? 'check-in' : 'check-out'
  const qr = await api<{ TOKEN_QR: string; EXPIRA_EN: string }>(`/shifts/${id}/${ruta}/qr`, { method: 'POST' })
  const vence = Date.parse(qr?.EXPIRA_EN)
  if (typeof qr?.TOKEN_QR !== 'string' || !qr.TOKEN_QR.trim() || !Number.isFinite(vence)) {
    throw new ErrorApi(502, 'La API no devolvió un código QR válido.')
  }
  const estado = tipo === 'entrada' ? 'CLAIMED' : 'IN_PROGRESS'
  const pestana = tipo === 'entrada' ? 'next' : 'act'
  guardarTurno(usuario, { ...base, estado, pestana })
  return { token: qr.TOKEN_QR, vence }
}

export function explicarConflictoTurno(error: unknown) {
  if (error instanceof ErrorApi && error.status === 409) {
    return `El turno cambió o ya no permite esta acción. ${error.message}`
  }
  return error instanceof Error ? error.message : 'No se pudo completar la acción.'
}

export interface ResumenPagos {
  retenido: number
  turnosRetenidos: Turno[]
  pagadoMes: number
  penalizaciones: number
  tarjeta: string
  movimientos: Movimiento[]
  metodos: MetodoPago[]
}

export async function obtenerResumenPagos(signal?: AbortSignal): Promise<ResumenPagos> {
  const retenidos = turnosDemo.filter((t) =>
    ['CLAIMED', 'IN_PROGRESS', 'COMPLETED'].includes(t.estado),
  )

  const retenido = retenidos.reduce(
    (total, turno) => total + calcularPago(turno).bruto,
    0,
  )

  const metodos = await listarMetodosPago(signal)
  const predeterminada = metodos.find(m => m.predeterminada)

  return espera({
    retenido,
    turnosRetenidos: retenidos,
    pagadoMes: 2840.5,
    penalizaciones: 44,
    tarjeta: predeterminada
      ? [predeterminada.tipo, predeterminada.ultimos4 ? `•••• ${predeterminada.ultimos4}` : ''].filter(Boolean).join(' ')
      : '',
    metodos,
    movimientos: MOVIMIENTOS,
  })
}

/** Liberación simulada después de 24 horas, sin auditoría pendiente. */
export async function liberarPagoFamilia(id: string) {
  const turno = turnosDemo.find((t) => t.id === id)

  if (!turno) {
    throw new Error('No encontramos ese turno.')
  }

  if (!puedeLiberarPago(turno)) {
    throw new Error(
      'El pago requiere 24 horas desde el cierre y no tener auditoría pendiente.',
    )
  }

  const liquidado: Turno = { ...turno, estado: 'SETTLED', pestana: 'past' }
  turnosDemo = turnosDemo.map(t => t.id === id ? liquidado : t)
  return espera(liquidado)
}
