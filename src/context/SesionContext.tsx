import { useEffect, useSyncExternalStore, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { autenticar } from '../servicios/acceso'
import { datosUsuario, escucharSesion, fijarSesion, obtenerSesion, ROLES_API } from '../servicios/sesion'

export function useSesion() {
  const sesion = useSyncExternalStore(escucharSesion, obtenerSesion)
  return { sesion, iniciarSesion, cerrarSesion }
}

async function iniciarSesion(correo: string, clave: string) {
  const resultado = await autenticar(correo, clave)
  fijarSesion({
    rol: ROLES_API[resultado.user.ROL],
    usuario: datosUsuario(resultado.user),
    token: resultado.access_token,
    expira: Date.now() + resultado.expires_in * 1000,
  })
}

function cerrarSesion() {
  fijarSesion(null)
}

export function SesionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const { sesion } = useSesion()

  useEffect(() => escucharSesion(() => {
    if (!obtenerSesion()) {
      void queryClient.cancelQueries()
      queryClient.clear()
    }
  }), [queryClient])

  useEffect(() => {
    if (!sesion) return
    const timer = window.setTimeout(() => {
      if (obtenerSesion()?.token === sesion.token) cerrarSesion()
    }, Math.max(0, sesion.expira - Date.now()))
    return () => window.clearTimeout(timer)
  }, [sesion])

  return children
}
