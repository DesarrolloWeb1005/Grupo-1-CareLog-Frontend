/**
 * Servicio de la agencia (panel, pendientes, en vivo). HOY simulado con src/mocks/agencia.ts.
 * Steve (S5): `liberarPago` → `PUT /care-records/:id/review`, `liquidarDisputa` → `PUT /disputes/:id/resolve`.
 * Sin endpoint todavía: las lecturas (registros, disputas, turnos del día, contadores del panel).
 */
import { useSyncExternalStore } from 'react'
import { EN_VIVO, PENDIENTES, type Pendiente } from '../mocks/agencia'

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
export const useCantidadPendientes = () => usePendientes().length

function quitar(id: string) {
  pendientes = pendientes.filter((p) => p.id !== id)
  avisar()
}

/** Libera el pago de una auditoría de nota (el registro queda aprobado). */
export async function liberarPago(id: string) {
  await espera(null)
  quitar(id)
}

export async function pedirAclaracion(_id: string) {
  return espera({ ok: true })
}

/** Reparte los fondos retenidos de una disputa. `porcentajeCuidador` de 0 a 100. */
export async function liquidarDisputa(id: string, porcentajeCuidador: number) {
  const p = pendientes.find((x) => x.id === id)
  if (!p) throw new Error('Esa disputa ya no está en la bandeja')
  if (porcentajeCuidador < 0 || porcentajeCuidador > 100) throw new Error('El reparto debe estar entre 0 y 100 %')
  await espera(null)
  quitar(id)
}

export const obtenerPanel = () =>
  espera({
    bloqueado: 3650,
    trabajosFallidos: 1,
    turnosHoy: 38,
  })

export const listarEnVivo = () => espera([...EN_VIVO])
