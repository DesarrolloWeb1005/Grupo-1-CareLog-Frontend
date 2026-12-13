import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, exigirSesionVigente } from './api'
import { fijarSesion, obtenerSesion, sincronizarSesion, type Sesion } from './sesion'

const clave = 'carelog.sesion.jwt'
const usuario = {
  id: 'coordinador', nombre: 'Coordinación', correo: 'coord@example.test',
  telefono: '', detalle: '', iniciales: 'C',
}
const sesion = (token: string, id = usuario.id): Sesion => ({
  rol: 'agencia', usuario: { ...usuario, id }, token, expira: Date.now() + 60_000,
})

let storage: Map<string, string>
let ventana: EventTarget
let desconectar: () => void

beforeEach(() => {
  storage = new Map()
  ventana = new EventTarget()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, valor: string) => storage.set(key, valor),
    removeItem: (key: string) => storage.delete(key),
  })
  vi.stubGlobal('window', ventana)
  desconectar = sincronizarSesion()
})

afterEach(() => {
  desconectar()
  fijarSesion(null)
  vi.unstubAllGlobals()
})

function cambioDePestana(key: string | null = clave) {
  ventana.dispatchEvent(Object.assign(new Event('storage'), { key }))
}

describe('sesión entre pestañas', () => {
  it('cierra la sesión cuando se borra el acceso en otra pestaña', () => {
    const anterior = sesion('token-A')
    fijarSesion(anterior)
    storage.delete(clave)
    cambioDePestana()
    expect(obtenerSesion()).toBeNull()
    expect(() => exigirSesionVigente(anterior)).toThrow('La sesión cambió')
  })

  it('adopta el cambio de cuenta sin reescribir la sesión compartida', () => {
    fijarSesion(sesion('token-A'))
    const nueva = sesion('token-B', 'otro-coordinador')
    storage.set(clave, JSON.stringify(nueva))
    cambioDePestana('carelog.dock')
    expect(obtenerSesion()?.token).toBe('token-A')
    cambioDePestana()
    expect(obtenerSesion()).toEqual(nueva)
    expect(storage.get(clave)).toBe(JSON.stringify(nueva))
  })

  it.each([200, 401])('descarta una respuesta %s iniciada por la cuenta anterior', async status => {
    fijarSesion(sesion('token-A'))
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('[]', { status })))
    const solicitud = api('/notifications')
    const nueva = sesion('token-B', 'otro-coordinador')
    storage.set(clave, JSON.stringify(nueva))
    cambioDePestana()
    await expect(solicitud).rejects.toMatchObject({ status: 401, message: expect.stringContaining('sesión cambió') })
    expect(obtenerSesion()).toEqual(nueva)
  })
})
