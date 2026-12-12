import { beforeEach, expect, it, vi } from 'vitest'
import { PENDIENTES } from '../mocks/agencia'
import { contarPendientes, tonoPendiente } from './pendientes'

beforeEach(() => {
  vi.resetModules()
})

it('cuenta cada categoría y el total de la bandeja', () => {
  expect(contarPendientes(PENDIENTES)).toEqual({ total: 6, audit: 3, disp: 2, risk: 1 })
})

it('convierte una auditoría en disputa y notifica sin cambiar el total', async () => {
  const agencia = await import('../servicios/agencia')
  const cambio = vi.fn()
  const desuscribir = agencia.suscribirPendientes(cambio)
  try {
    await agencia.abrirDisputa('SH-1055', 'Auditoría', 'Revisar la nota del turno')
    expect(contarPendientes(agencia.instantaneaPendientes())).toEqual({
      total: 6, audit: 2, disp: 3, risk: 1,
    })
    expect(cambio).toHaveBeenCalledTimes(1)
  } finally {
    desuscribir()
  }
})

it('reduce el total al liberar y al liquidar, y rechaza un reparto inválido', async () => {
  const agencia = await import('../servicios/agencia')
  await agencia.liberarPago('SH-1055')
  expect(contarPendientes(agencia.instantaneaPendientes()).total).toBe(5)
  await expect(agencia.liquidarDisputa('SH-1048', 101)).rejects.toThrow()
  expect(contarPendientes(agencia.instantaneaPendientes()).total).toBe(5)
  await agencia.liquidarDisputa('SH-1048', 65)
  expect(contarPendientes(agencia.instantaneaPendientes())).toEqual({
    total: 4, audit: 2, disp: 1, risk: 1,
  })
})

it.each([[58, 'warn'], [81, 'bad']])('colorea un pendiente de riesgo %s como %s', (riesgo, tono) => {
  expect(tonoPendiente({ ...PENDIENTES[0], riesgo })).toBe(tono)
})
