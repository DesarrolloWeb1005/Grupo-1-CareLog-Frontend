import { describe, expect, it } from 'vitest'
import { calcularPago, calcularPenalizacion, dinero } from './pagos'
import { esCancelado, indiceEstado } from './estados'

describe('calcularPago (números de la plantilla)', () => {
  it('SH-1042: 4 h × $28 + $15 de bono', () => {
    expect(calcularPago({ tarifa: 28, horas: 4, bono: 15 })).toEqual({
      base: 112,
      bruto: 127,
      comision: 12.7,
      neto: 114.3,
    })
  })

  it('sin bono', () => {
    expect(calcularPago({ tarifa: 42, horas: 3 })).toMatchObject({ bruto: 126, comision: 12.6, neto: 113.4 })
  })

  it('turno nocturno de 8 h con bono', () => {
    expect(calcularPago({ tarifa: 24, horas: 8, bono: 20 })).toMatchObject({ bruto: 212, neto: 190.8 })
  })
})

describe('calcularPenalizacion', () => {
  it('es el 50 % del bruto', () => {
    expect(calcularPenalizacion(127)).toBe(63.5)
  })
})

describe('dinero', () => {
  it('formatea con dos decimales', () => {
    expect(dinero(1284.5)).toBe('$1,284.50')
    expect(dinero(0)).toBe('$0.00')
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
