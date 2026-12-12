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

export async function liberarPago(id: string) {
  const actual = pendientes.find((p) => p.id === id)

  if (!actual || actual.tipo !== 'audit') {
    throw new Error('La auditoría ya fue resuelta')
  }

  await espera(null)
  quitar(id)

  return { ok: true }
}

export async function abrirDisputa(
  id: string,
  motivo: string,
  descripcion: string,
) {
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

  await espera(null)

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

  await espera(null)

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
  const actual = pendientes.find((p) => p.id === id)

  if (!actual || actual.tipo !== 'disp') {
    throw new Error('La disputa ya no está disponible')
  }

  if (
    !Number.isFinite(porcentajeCuidador) ||
    porcentajeCuidador < 0 ||
    porcentajeCuidador > 100
  ) {
    throw new Error('El reparto debe estar entre 0 y 100 %')
  }

  await espera(null)
  quitar(id)

  return { ok: true }
}

export const obtenerPanel = () =>
  espera({
    bloqueado: 3650,
    trabajosFallidos: 1,
    turnosHoy: 38,
  })

export const listarEnVivo = () => espera([...EN_VIVO])
