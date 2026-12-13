import { afterEach, expect, it, vi } from 'vitest'
import { api } from './api'
import { reclamarTurno } from './cuidador'
import { fijarSesion } from './sesion'

vi.mock('./api', () => ({ api: vi.fn() }))

afterEach(() => {
  fijarSesion(null)
  vi.resetAllMocks()
})

it('reutiliza la clave al reintentar el mismo turno y separa los intentos de otros turnos', async () => {
  fijarSesion({
    rol: 'cuidador', token: 'sesion-prueba', expira: Date.now() + 60000,
    usuario: { id: 'cuidador-prueba', correo: '', nombre: '', detalle: '', iniciales: '', telefono: '' },
  })
  const id = '9011ac8c-f6da-47a1-8dde-dd4bd125bbe2'
  const otro = '968634f0-c582-498d-9b88-c6d374227c29'
  const posicion = { lat: 14, lng: -87 }
  const llamada = vi.mocked(api).mockRejectedValue(new Error('Conexión o conflicto'))
  for (const turno of [id, otro, id]) await expect(reclamarTurno(turno, posicion)).rejects.toThrow()

  const claves = llamada.mock.calls.map(([, opciones]) => (opciones?.body as { CLAVE_INTENTO: string }).CLAVE_INTENTO)
  expect(claves[0]).toMatch(/^[0-9a-f-]{36}$/)
  expect(claves[2]).toBe(claves[0])
  expect(claves[1]).not.toBe(claves[0])
  expect(llamada).toHaveBeenCalledWith('/shifts/claim', {
    method: 'POST', body: { ID_TURNO: id, LATITUD: 14, LONGITUD: -87, CLAVE_INTENTO: claves[0] },
  })
})
