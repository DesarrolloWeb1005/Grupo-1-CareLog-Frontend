/**
 * Servicio de turnos y cuidadores. HOY devuelve datos simulados (src/mocks/turnos.ts).
 * Steve (S2/S3): reemplazar el cuerpo de cada función por la llamada al API
 * (`POST /shifts`, `PUT /shifts`, `POST /shifts/cancel`, `POST /disputes`…). Las pantallas no cambian.
 * `GET /shifts`, `GET /shifts/:id` y el listado de cuidadores aún no existen en el backend.
 */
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
import {
  listarMetodosPago,
  metodoPredeterminado,
  type MetodoPago,
} from './metodosPago'

const espera = <T>(valor: T, ms = 180) => new Promise<T>((r) => setTimeout(() => r(valor), ms))

let turnos: Turno[] = TURNOS.map((t) => ({ ...t }))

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
  certificaciones: string[]
}

export const listarTurnos = () => espera([...turnos])
export const obtenerTurno = async (id: string) => {
  const t = turnos.find((x) => x.id === id)
  if (!t) throw new Error('No encontramos ese turno')
  return espera({ ...t })
}
export const listarCuidadores = () => espera([...CUIDADORES])
export const obtenerCuidador = async (id: string): Promise<Cuidador> => {
  const c = CUIDADORES.find((x) => x.id === id)
  if (!c) throw new Error('No encontramos a ese cuidador')
  return espera(c)
}

function horaFin(inicio: string, horas: number) {
  const [h, m] = inicio.split(':').map(Number)
  return `${String((h + horas) % 24).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/** Crea un turno en borrador. */
export async function crearTurno(n: NuevoTurno): Promise<Turno> {
  const turno: Turno = {
    id: `SH-${1060 + turnos.length}`,
    tipo: n.tipo,
    icono: n.icono,
    para: n.para,
    diaSemana: n.diaSemana,
    dia: n.dia,
    mes: n.mes,
    inicio: n.inicio,
    fin: horaFin(n.inicio, n.horas),
    horas: n.horas,
    tarifa: n.tarifa,
    bono: n.bono,
    inicioISO: n.inicioISO,
    finISO: n.finISO,
    tareas: n.tareas.map((t) => ({ ...t })),
    certificaciones: [...n.certificaciones],
    estado: 'DRAFT',
    cuidadorId: null,
    pestana: 'next',
  }
  turnos = [turno, ...turnos]
  return espera(turno)
}

function cambiarEstado(id: string, estado: Turno['estado'], pestana?: Turno['pestana']) {
  turnos = turnos.map((t) => (t.id === id ? { ...t, estado, pestana: pestana ?? t.pestana } : t))
  return espera(turnos.find((t) => t.id === id)!)
}
export const publicarTurno = (id: string) => cambiarEstado(id, 'PUBLISHED')
/** Cancelar: sin cargo si el turno aún no fue asignado; con penalización si ya tiene cuidador. */
export const cancelarTurno = async (id: string, _motivo: string) => {
  const t = turnos.find((x) => x.id === id)
  return cambiarEstado(id, t?.estado === 'CLAIMED' ? 'CANCELLED_WITH_PENALTY' : 'CANCELLED_NO_FEE', 'past')
}
export const abrirDisputa = async (_id: string, _motivo: string, _descripcion: string) => espera({ estado: 'ABIERTA' })

/** Token del QR de check-in/out (300 s de vigencia). Steve: `POST /shifts/:id/check-in/qr` o `/check-out/qr`. */
export const generarQr = async (id: string, tipo: 'entrada' | 'salida') =>
  espera({ token: `${id}-${tipo}-${Date.now()}`, expiraEn: 300 })

export interface ResumenPagos {
  retenido: number
  turnosRetenidos: Turno[]
  pagadoMes: number
  penalizaciones: number
  tarjeta: string
  movimientos: Movimiento[]
  metodos: MetodoPago[]
}

export async function obtenerResumenPagos(): Promise<ResumenPagos> {
  const retenidos = turnos.filter((t) =>
    ['CLAIMED', 'IN_PROGRESS', 'COMPLETED'].includes(t.estado),
  )

  const retenido = retenidos.reduce(
    (total, turno) => total + calcularPago(turno).bruto,
    0,
  )

  const predeterminada = metodoPredeterminado()

  return espera({
    retenido,
    turnosRetenidos: retenidos,
    pagadoMes: 2840.5,
    penalizaciones: 44,
    tarjeta: predeterminada
      ? `${predeterminada.marca} •••• ${predeterminada.ultimos4}`
      : '',
    metodos: listarMetodosPago(),
    movimientos: MOVIMIENTOS,
  })
}

/** Liberación simulada después de 24 horas, sin auditoría pendiente. */
export async function liberarPagoFamilia(id: string) {
  const turno = turnos.find((t) => t.id === id)

  if (!turno) {
    throw new Error('No encontramos ese turno.')
  }

  if (!puedeLiberarPago(turno)) {
    throw new Error(
      'El pago requiere 24 horas desde el cierre y no tener auditoría pendiente.',
    )
  }

  return cambiarEstado(id, 'SETTLED', 'past')
}