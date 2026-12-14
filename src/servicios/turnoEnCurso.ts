import { MOVIMIENTOS_CUIDADOR, SEMANA_GANANCIAS } from '../mocks/cuenta'
import { ErrorApi } from '../lib/errores'
import { dinero } from '../lib/pagos'
import { desglosarRetiro, validarRetiro } from '../lib/retiros'
import type { Movimiento } from '../mocks/cuenta'
import type { Coordenadas } from '../lib/geo'
import { api } from './api'
import { obtenerSesion } from './sesion'
import { esIdTurno, guardarTurnoCuidador, type TurnoCuidadorApi } from './turnosCuidador'

const espera = <T>(valor: T, ms = 250) => new Promise<T>((r) => setTimeout(() => r(valor), ms))

export const RADIO_METROS = 100
export const VENTANA_MINUTOS = 15
export const MAX_NOTA = 10000

interface DatosQr {
  id: string
  ubicacion: Coordenadas
  distancia: number
  qrToken: string
}

function datosQr(datos: DatosQr) {
  if (!datos.qrToken.trim()) throw new ErrorApi(403, 'Falta escanear el QR del cliente')
  if (!esIdTurno(datos.id)) throw new ErrorApi(400, 'Ingresa el UUID del turno')
  if (!Number.isFinite(datos.distancia) || datos.distancia > RADIO_METROS) {
    throw new ErrorApi(400, 'Estás a más de 100 m del domicilio o falta tu ubicación')
  }
  return { ID_TURNO: datos.id, TOKEN_QR: datos.qrToken.trim(), LATITUD: datos.ubicacion.lat, LONGITUD: datos.ubicacion.lng }
}

export async function confirmarLlegada(datos: DatosQr & { minutos: number }) {
  const body = datosQr(datos)
  if (!Number.isFinite(datos.minutos) || Math.abs(datos.minutos) > VENTANA_MINUTOS) {
    throw new ErrorApi(400, 'Fuera de la ventana de ±15 min')
  }
  const usuario = obtenerSesion()?.usuario.id
  const turno = await api<TurnoCuidadorApi>('/shifts/check-in', { method: 'POST', body })
  if (usuario) guardarTurnoCuidador(usuario, turno)
  return turno
}

export async function cerrarTurno(datos: DatosQr & { nota: string }) {
  if (!datos.nota.trim()) {
    throw new ErrorApi(400, 'Escribe la nota del turno')
  }

  if (datos.nota.length > MAX_NOTA) {
    throw new ErrorApi(
      400,
      'La nota supera los 10 000 caracteres',
    )
  }

  const usuario = obtenerSesion()?.usuario.id
  const resultado = await api<{ turno: TurnoCuidadorApi; registroId: string; trabajoId: string }>('/shifts/check-out', {
    method: 'POST', body: { ...datosQr(datos), ENTRADA_CRUDA: datos.nota.trim() },
  })
  if (usuario) guardarTurnoCuidador(usuario, resultado.turno)
  return resultado
}

export function mensajeVerificacion(error: unknown) {
  if (error instanceof ErrorApi && error.status === 403) return `QR o permiso inválido. ${error.message}`
  if (error instanceof ErrorApi && error.status === 409) return `El QR ya se usó o el turno cambió. ${error.message}`
  return error instanceof Error ? error.message : 'No se pudo verificar el turno.'
}

export interface Incidente {
  tipo: string
  gravedad: 'LOW' | 'MEDIUM' | 'HIGH'
  nota: string
  foto: boolean
  avisarFamilia: boolean
}
export const reportarIncidente = (_i: Incidente) => espera({ ok: true })
let saldoDisponible = 2842.6
let retirosSimulados: Movimiento[] = []

export const obtenerGanancias = () =>
  espera({
    disponible: saldoDisponible,
    en24h: 630,
    enRevision: 540,
    mes: 5140,
    semana: SEMANA_GANANCIAS,
    totalSemana: 3861,
    movimientos: [
      ...retirosSimulados,
      ...MOVIMIENTOS_CUIDADOR,
    ],
  })

/**
 * Retiro local simulado.
 * No envía dinero ni almacena la cuenta bancaria completa.
 */
export async function retirar(monto: number, cuenta: string) {
  const error = validarRetiro(
    monto,
    saldoDisponible,
    cuenta,
  )

  if (error) throw new ErrorApi(400, error)
  const { neto, comision } = desglosarRetiro(monto)
  const ultimos4 = cuenta.replace(/\D/g, '').slice(-4)
  await espera(null)

  saldoDisponible = +(saldoDisponible - monto).toFixed(2)
  retirosSimulados = [
    {
      id: `retiro-${Date.now()}`,
      icono: 'upload',
      tono: 'neu',
      titulo: 'Retiro solicitado',
      detalle: `Cuenta •••• ${ultimos4} · Comisión ${dinero(comision)} · Neto ${dinero(neto)}`,
      monto: `−${dinero(monto)}`,
    },
    ...retirosSimulados,
  ]

  return { ok: true, monto, comision, neto }
}
export function abrirDisputaCuidador(turnoId: string, motivo: string, descripcion: string) {
  return api<{ ID_DISPUTA: string; ID_TURNO: string; ESTADO: string }>('/disputes', {
    method: 'POST',
    body: { ID_TURNO: turnoId, MOTIVO: `${motivo}: ${descripcion.trim()}` },
  })
}

export interface CertificacionCatalogo {
  ID_CERTIFICACION: string
  NOMBRE: string
  DESCRIPCION: string | null
}
export const listarCertificaciones = (signal?: AbortSignal) => api<CertificacionCatalogo[]>('/certifications', { signal })
export function subirCertificacion(datos: {
  ID_CERTIFICACION: string; FECHA_EMISION?: string; FECHA_VENCIMIENTO?: string; URL_DOCUMENTO?: string
}) {
  return api<{ ID_CUIDADOR_CERT: string; ID_CERTIFICACION: string; VERIFICADA: boolean }>('/certifications/me', {
    method: 'POST', body: datos,
  })
}
