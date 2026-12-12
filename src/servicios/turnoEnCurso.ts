/**
 * Servicio del turno en curso, ganancias y certificaciones del cuidador. HOY simulado.
 * Steve (S4): `confirmarLlegada` → `POST /shifts/check-in` (lat, lng, token del QR),
 * `cerrarTurno` → `POST /shifts/check-out`, certificaciones → `GET /certifications` y `POST /certifications/me`.
 * Sin endpoint todavía: incidentes y ganancias/ledger.
 */
import { CERTIFICACIONES_CUIDADOR, MOVIMIENTOS_CUIDADOR, SEMANA_GANANCIAS, type Certificacion } from '../mocks/cuenta'
import { ErrorApi } from '../lib/errores'

const espera = <T>(valor: T, ms = 250) => new Promise<T>((r) => setTimeout(() => r(valor), ms))

export const RADIO_METROS = 100
export const VENTANA_MINUTOS = 15
export const MAX_NOTA = 10000

export async function confirmarLlegada(datos: {
  distancia: number
  minutos: number
  qrToken: string
}) {
  if (datos.distancia > RADIO_METROS) {
    throw new ErrorApi(403, 'Estás a más de 100 m del domicilio')
  }

  if (Math.abs(datos.minutos) > VENTANA_MINUTOS) {
    throw new ErrorApi(409, 'Fuera de la ventana de ±15 min')
  }

  if (!datos.qrToken.trim()) {
    throw new ErrorApi(403, 'Falta escanear el QR del cliente')
  }

  // DEMO: aquí todavía no se valida la firma ni expiración del QR.
  // Steve (S4): POST /shifts/check-in con token, lat y lng.

  return espera({ hora: '09:04' })
}

export async function cerrarTurno(datos: {
  nota: string
  conMedicina: boolean
  qrToken: string
  distancia: number
}) {
  if (!datos.nota.trim()) {
    throw new ErrorApi(400, 'Escribe la nota del turno')
  }

  if (datos.nota.length > MAX_NOTA) {
    throw new ErrorApi(
      400,
      'La nota supera los 10 000 caracteres',
    )
  }

  if (!datos.qrToken.trim()) {
    throw new ErrorApi(403, 'Falta escanear el QR de salida')
  }

  if (datos.distancia > RADIO_METROS) {
    throw new ErrorApi(403, 'Estás a más de 100 m del domicilio')
  }

  // DEMO: la validación real del QR y los registros
  // de cuidado se implementarán al integrar la API.

  return espera({
    enRevision: !datos.conMedicina,
    pagoNeto: 630,
  })
}

export interface Incidente {
  tipo: string
  gravedad: 'LOW' | 'MEDIUM' | 'HIGH'
  nota: string
  foto: boolean
  avisarFamilia: boolean
}
export const reportarIncidente = (_i: Incidente) => espera({ ok: true })

export const obtenerGanancias = () =>
  espera({
    disponible: 2842.6,
    en24h: 630,
    enRevision: 540,
    mes: 5140,
    semana: SEMANA_GANANCIAS,
    totalSemana: 3861,
    movimientos: MOVIMIENTOS_CUIDADOR,
  })
export const retirar = (_monto: number) => espera({ ok: true })
export const abrirDisputaCuidador = (_turnoId: string, _motivo: string, _descripcion: string) => espera({ estado: 'ABIERTA' })

let certificaciones: Certificacion[] = CERTIFICACIONES_CUIDADOR.map((c) => ({ ...c }))
export const listarCertificaciones = () => espera([...certificaciones])
export async function subirCertificacion(id: string, _archivo: File | null) {
  certificaciones = certificaciones.map((c) => (c.id === id ? { ...c, estado: 'pendiente', detalle: 'en revisión de la agencia' } : c))
  return espera({ ok: true })
}
