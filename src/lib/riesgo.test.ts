import { expect, it } from 'vitest'
import { nivelRiesgo, tonoRiesgo } from './riesgo'

it.each([
  [0, 'bajo'], [50, 'bajo'], [51, 'medio'], [75, 'medio'],
  [76, 'alto'], [100, 'alto'],
])('clasifica %s como %s', (puntaje, nivel) => {
  expect(nivelRiesgo(puntaje)).toBe(nivel)
})

it.each([[58, 'warn'], [81, 'bad']])('asigna al riesgo %s el tono %s', (puntaje, tono) => {
  expect(tonoRiesgo(puntaje)).toBe(tono)
})

it('rechaza puntajes fuera de rango y no finitos', () => {
  for (const puntaje of [-1, 101, NaN, Infinity, -Infinity]) {
    expect(() => nivelRiesgo(puntaje)).toThrow(RangeError)
  }
})
