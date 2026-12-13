/**
 * Servicio de la agencia (panel, pendientes, en vivo). HOY simulado con src/mocks/agencia.ts.
 * Resolver una disputa real usa PUT /disputes/:id/resolve. Revisar una nota
 * de cuidado no equivale a liberar manualmente un pago.
 * Sin endpoint todavía: las lecturas (registros, disputas, turnos del día, contadores del panel).
 */
import { useSyncExternalStore } from 'react'
import { contarPendientes } from '../lib/pendientes'
import { calcularReparto } from '../lib/repartos'
import { COLORES_RESUMEN, EN_VIVO, PENDIENTES, RESUMEN_HOY, type Pendiente } from '../mocks/agencia'

const espera = <T>(valor: T, ms = 200) => new Promise<T>((r) => setTimeout(() => r(valor), ms))

/* ---- Almacén de pendientes: el contador del menú se actualiza al resolver ---- */
let pendientes: Pendiente[] = PENDIENTES.map((p) => ({ ...p }))
const oyentes = new Set<() => void>()
const avisar = () => oyentes.forEach((o) => o())

export const suscribirPendientes = (cb: () => void) => {
  oyentes.add(cb)
  return () => oyentes.delete(cb)
}
export const instantaneaPendientes = () => pendientes
export const usePendientes = () => useSyncExternalStore(suscribirPendientes, instantaneaPendientes)
export const useCantidadPendientes = () => contarPendientes(usePendientes()).total

function quitar(id: string) {
  pendientes = pendientes.filter((p) => p.id !== id)
  avisar()
}

export async function liberarPago(id: string) {
  await espera(null)
  const actual = pendientes.find((p) => p.id === id)

  if (!actual || actual.tipo !== 'audit') {
    throw new Error('La auditoría ya fue resuelta')
  }

  quitar(id)

  return { ok: true }
}

export async function abrirDisputa(
  id: string,
  motivo: string,
  descripcion: string,
) {
  await espera(null)
  const actual = pendientes.find((p) => p.id === id)

  if (!actual || actual.tipo !== 'audit') {
    throw new Error('La auditoría ya no está disponible')
  }

  if (!motivo.trim()) {
    throw new Error('Elegí un motivo')
  }

  if (
    descripcion.trim().length < 10 ||
    descripcion.trim().length > 1000
  ) {
    throw new Error(
      'La descripción debe tener entre 10 y 1000 caracteres',
    )
  }

  pendientes = pendientes.map((p) =>
    p.id === id
      ? {
          ...p,
          tipo: 'disp',
          icono: 'scale',
          tono: 'warn',
          titulo: 'Disputa: ' + motivo,
          motivoDisputa: motivo,
          descripcionDisputa: descripcion.trim(),
        }
      : p,
  )

  avisar()
  return { ok: true }
}

export async function pedirAclaracion(
  id: string,
  mensaje: string,
) {
  await espera(null)
  const actual = pendientes.find((p) => p.id === id)

  if (!actual || actual.tipo !== 'audit') {
    throw new Error('La auditoría ya no está disponible')
  }

  if (
    mensaje.trim().length < 10 ||
    mensaje.trim().length > 500
  ) {
    throw new Error(
      'El mensaje debe tener entre 10 y 500 caracteres',
    )
  }

  pendientes = pendientes.map((p) =>
    p.id === id
      ? { ...p, aclaracion: mensaje.trim() }
      : p,
  )

  avisar()
  return { ok: true }
}

export async function liquidarDisputa(
  id: string,
  porcentajeCuidador: number,
) {
  await espera(null)
  const actual = pendientes.find((p) => p.id === id)

  if (!actual || actual.tipo !== 'disp') {
    throw new Error('La disputa ya no está disponible')
  }

  const reparto = calcularReparto(actual.monto, porcentajeCuidador)
  if (reparto.diferencia !== 0 || reparto.total !== actual.monto) {
    throw new Error('El reparto no coincide con los fondos retenidos')
  }

  quitar(id)

  return { ok: true }
}

export const obtenerPanel = () =>
  espera({
    bloqueado: 3650,
    trabajosFallidos: 1,
    turnosHoy: 38,
    resumen: RESUMEN_HOY.map(([icono, cantidad, etiqueta], i) => ({ icono, cantidad, etiqueta, color: COLORES_RESUMEN[i] })),
  })

export const listarEnVivo = () => espera([...EN_VIVO])
