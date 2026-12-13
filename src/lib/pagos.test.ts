import { describe, expect, it } from 'vitest'
import { calcularPago, calcularPenalizacion, condicionCancelacion, dinero } from './pagos'
import { esCancelado, indiceEstado } from './estados'

describe('calcularPago (datos de ejemplo en HNL)', () => {
  it('SH-1042: 4 h × L 150 + L 100 de bono', () => {
    expect(calcularPago({ tarifa: 150, horas: 4, bono: 100 })).toEqual({
      base: 600,
      bruto: 700,
      comision: 70,
      neto: 630,
    })
  })

  it('sin bono', () => {
    expect(calcularPago({ tarifa: 200, horas: 3 })).toMatchObject({
      bruto: 600,
      comision: 60,
      neto: 540,
    })
  })

  it('turno nocturno de 8 h con bono', () => {
    expect(calcularPago({ tarifa: 180, horas: 8, bono: 250 })).toMatchObject({
      bruto: 1690,
      neto: 1521,
    })
  })

  it('redondea el punto medio igual que el API', () => {
    expect(calcularPago({ tarifa: 0.15, horas: 1 })).toEqual({
      base: 0.15, bruto: 0.15, comision: 0.02, neto: 0.13,
    })
    expect(calcularPenalizacion(0.15)).toBe(0.02)
  })
})

describe('aviso de cancelación de familia', () => {
  const inicio = '2027-01-02T18:00:00.000Z'
  const medianoche = Date.parse('2027-01-01T18:00:00.000Z')

  it('cobra desde exactamente 24 h para un turno publicado', () => {
    expect(condicionCancelacion('PUBLISHED', inicio, medianoche - 1)).toBe('sin-costo')
    expect(condicionCancelacion('PUBLISHED', inicio, medianoche)).toBe('penalizacion')
  })

  it('distingue borradores y turnos asignados ya iniciados', () => {
    expect(condicionCancelacion('DRAFT', inicio, Date.parse(inicio))).toBe('sin-costo')
    expect(condicionCancelacion('CLAIMED', inicio, medianoche - 1)).toBe('penalizacion')
    expect(condicionCancelacion('CLAIMED', inicio, Date.parse(inicio))).toBe('iniciada')
    expect(condicionCancelacion('PUBLISHED', undefined, medianoche)).toBe('por-confirmar')
  })
})

describe('calcularPenalizacion', () => {
  it('es el 10 % del bruto', () => {
    expect(calcularPenalizacion(700)).toBe(70)
  })

  it('no aplica penalización cuando el bruto es cero', () => {
    expect(calcularPenalizacion(0)).toBe(0)
  })
})

describe('dinero', () => {
  it('formatea con dos decimales', () => {
    expect(dinero(1284.5).replace(/\s/g, ' ')).toBe('L 1,284.50')
    expect(dinero(0).replace(/\s/g, ' ')).toBe('L 0.00')
  })
})

describe('estados', () => {
  it('ubica los cancelados donde se cortó el flujo', () => {
    expect(indiceEstado('CANCELLED_NO_FEE')).toBe(1)
    expect(indiceEstado('CANCELLED_WITH_PENALTY')).toBe(2)
    expect(indiceEstado('SETTLED')).toBe(5)
  })

  it('detecta cancelados', () => {
    expect(esCancelado('CANCELLED_NO_FEE')).toBe(true)
    expect(esCancelado('DRAFT')).toBe(false)
  })
})
