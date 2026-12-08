import { createContext, useContext, useState, type ReactNode } from 'react'
import type { Rol } from '../config/navegacion'
import { USUARIOS, type UsuarioSesion } from '../mocks/usuarios'

interface Sesion {
  rol: Rol
  usuario: UsuarioSesion
}
interface SesionValor {
  sesion: Sesion | null
  iniciarSesion: (rol: Rol) => void
  cambiarRol: (rol: Rol) => void
  cerrarSesion: () => void
}

const CLAVE = 'carelog.sesion'
const SesionContext = createContext<SesionValor | null>(null)

export function useSesion() {
  const ctx = useContext(SesionContext)
  if (!ctx) throw new Error('useSesion debe usarse dentro de <SesionProvider>')
  return ctx
}

function leer(): Sesion | null {
  try {
    const rol = localStorage.getItem(CLAVE) as Rol | null
    return rol && USUARIOS[rol] ? { rol, usuario: USUARIOS[rol] } : null
  } catch {
    return null
  }
}

/**
 * Sesión SIMULADA (tarea J1). Solo guarda el rol elegido para poder navegar las pantallas.
 * Steve (S1): reemplazar por `POST /auth/login`, token Bearer, `GET /usuarios/me` y guard por rol.
 */
export function SesionProvider({ children }: { children: ReactNode }) {
  const [sesion, setSesion] = useState<Sesion | null>(leer)

  const fijar = (rol: Rol) => {
    localStorage.setItem(CLAVE, rol)
    setSesion({ rol, usuario: USUARIOS[rol] })
  }
  const cerrarSesion = () => {
    localStorage.removeItem(CLAVE)
    setSesion(null)
  }

  return (
    <SesionContext.Provider value={{ sesion, iniciarSesion: fijar, cambiarRol: fijar, cerrarSesion }}>
      {children}
    </SesionContext.Provider>
  )
}
