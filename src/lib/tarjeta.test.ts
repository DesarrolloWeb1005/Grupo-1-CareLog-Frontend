import { describe, expect, it } from 'vitest'
import { formatearNumero, formatearVence, tokenizar, validarTarjeta } from './tarjeta'

const hoy = new Date(2026, 11, 14)
const buena = { numero: '4242 4242 4242 4242', vence: '12/26', cvv: '123' }

describe('tarjeta', () => {
  it('acepta una tarjeta que vence este mes', () => expect(validarTarjeta(buena, hoy)).toBe(''))
  it('rechaza número, vencimiento y código inválidos', () => {
    expect(validarTarjeta({ ...buena, numero: '4242 4242 4242 4241' }, hoy)).toMatch(/número/)
    expect(validarTarjeta({ ...buena, vence: '11/26' }, hoy)).toMatch(/vencida/)
    expect(validarTarjeta({ ...buena, vence: '13/30' }, hoy)).toMatch(/MM\/AA/)
    expect(validarTarjeta({ ...buena, cvv: '1' }, hoy)).toMatch(/código/)
  })
  it('da formato mientras se escribe', () => {
    expect(formatearNumero('4242424242424242')).toBe('4242 4242 4242 4242')
    expect(formatearVence('1229')).toBe('12/29')
  })
  it('el token no contiene el número', () => {
    expect(tokenizar(buena.numero)).toMatch(/^tok_sim_[0-9a-f]{32}$/)
    expect(tokenizar('4000 0000 0000 0002')).toMatch(/^tok_decline_/)
  })
})
