import { useCallback, useEffect, useState } from 'react'

export interface Asincrono<T> {
  datos: T | null
  cargando: boolean
  error: string | null
  recargar: () => void
}

/** Ejecuta una función asíncrona al montar y expone carga/error. Usado por las pantallas para leer servicios. */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[] = []): Asincrono<T> {
  const [datos, setDatos] = useState<T | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let vivo = true
    setCargando(true)
    setError(null)
    fn()
      .then((d) => vivo && setDatos(d))
      .catch((e: unknown) => vivo && setError(e instanceof Error ? e.message : 'Error desconocido'))
      .finally(() => vivo && setCargando(false))
    return () => {
      vivo = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version])

  const recargar = useCallback(() => setVersion((v) => v + 1), [])
  return { datos, cargando, error, recargar }
}
