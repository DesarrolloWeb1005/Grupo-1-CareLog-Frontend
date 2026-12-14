import { useQuery } from '@tanstack/react-query'
import { useSesion } from '../context/SesionContext'

/** Consulta a la API aislada por usuario: al cambiar de sesión no se reutilizan datos. */
export function useConsulta<T>(clave: string, cargar: (signal: AbortSignal) => Promise<T>, refrescarCada?: number) {
  const { sesion } = useSesion()
  return useQuery({
    queryKey: [clave, sesion?.usuario.id],
    queryFn: ({ signal }) => cargar(signal),
    enabled: Boolean(sesion),
    refetchInterval: refrescarCada,
  })
}
