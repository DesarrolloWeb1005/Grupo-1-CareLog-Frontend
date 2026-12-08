/**
 * Servicio del cuidador (buscar, reclamar, agenda). HOY usa datos simulados (src/mocks/cuidador.ts).
 * Steve (S3): `reclamarTurno` pasa a `POST /shifts/claim` (lat, lng y la clave de idempotencia),
 * `soltarTurno` a `POST /shifts/cancel`. `GET /shifts` (ofertas y agenda) aún no existe en el backend.
 */
import { ErrorApi } from '../lib/errores'
import { ASIGNADOS, MIS_CERTIFICACIONES, OFERTAS, SEMANA, type Asignado, type DiaAgenda, type Oferta } from '../mocks/cuidador'

const espera = <T>(valor: T, ms = 180) => new Promise<T>((r) => setTimeout(() => r(valor), ms))

let ofertas: Oferta[] = OFERTAS.map((o) => ({ ...o }))
let asignados: Asignado[] = ASIGNADOS.map((a) => ({ ...a }))

export const cumpleCertificaciones = (o: Oferta) => o.certificaciones.every((c) => MIS_CERTIFICACIONES.includes(c))
export const certificacionesFaltantes = (o: Oferta) => o.certificaciones.filter((c) => !MIS_CERTIFICACIONES.includes(c))

export const listarOfertas = () => espera([...ofertas])
export const listarAsignados = () => espera([...asignados])
export const obtenerSemana = (): Promise<DiaAgenda[]> => espera(SEMANA)

/**
 * Reclamar un turno. `claveIdempotencia` debe generarse una vez por intento y reutilizarse en los
 * reintentos para no reclamar dos veces. Errores: 403 falta certificación, 409 choca o el cliente no tiene pago.
 */
export async function reclamarTurno(id: string, _claveIdempotencia: string): Promise<void> {
  const o = ofertas.find((x) => x.id === id)
  if (!o) throw new ErrorApi(404, 'Ese turno ya no está disponible')
  if (!cumpleCertificaciones(o)) throw new ErrorApi(403, 'Falta certificación')
  if (o.conflicto) throw new ErrorApi(409, 'Choca con otro turno')
  await espera(null, 500)
  ofertas = ofertas.filter((x) => x.id !== id)
  asignados = [...asignados, { id: o.id, diaSemana: o.fecha.split(' ')[0], dia: o.fecha.split(' ')[1] ?? '', horario: o.horario, paciente: o.paciente, icono: o.icono, horasRestantes: 48 }]
}

/** Soltar un turno asignado: sin costo con más de 24 h de aviso, con penalización si no. */
export async function soltarTurno(id: string, _motivo: string): Promise<{ conPenalizacion: boolean }> {
  const a = asignados.find((x) => x.id === id)
  if (!a) throw new ErrorApi(404, 'No encontramos ese turno')
  asignados = asignados.map((x) => (x.id === id ? { ...x, soltado: true } : x))
  return espera({ conPenalizacion: a.horasRestantes <= 24 })
}
