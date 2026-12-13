import { useQuery } from '@tanstack/react-query'
import { useSesion } from '../../context/SesionContext'

export function useFamiliaQuery<T>(clave: string, cargar: (signal: AbortSignal) => Promise<T>, partes: unknown[] = []) {
  const { sesion } = useSesion()
  const consulta = useQuery({
    queryKey: ['familia', sesion?.usuario.id, clave, ...partes],
    queryFn: ({ signal }) => cargar(signal),
    enabled: Boolean(sesion),
  })
  return {
    datos: consulta.data ?? null,
    cargando: consulta.isPending,
    error: consulta.error?.message ?? null,
    recargar: () => { void consulta.refetch() },
  }
}
