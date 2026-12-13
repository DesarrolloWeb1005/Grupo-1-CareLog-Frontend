import { useQuery } from '@tanstack/react-query'
import { useSesion } from '../context/SesionContext'
import { api } from './api'

export type PendienteApi = { tipo: 'registro' | 'disputa'; id: string }
export type Revision = 'APROBADA' | 'RECHAZADA'

export function revisarRegistro(id: string, estado: Revision, motivo: string) {
  return api<{ ESTADO_REVISION: Revision }>(`/care-records/${id}/review`, {
    method: 'PUT',
    body: { ESTADO_REVISION: estado, MOTIVO_REVISION: motivo },
  })
}

export function resolverDisputa(id: string, cliente: number, cuidador: number, resolucion: string) {
  return api<{ ESTADO: string }>(`/disputes/${id}/resolve`, {
    method: 'PUT',
    body: { MONTO_A_CLIENTE: cliente, MONTO_A_CUIDADOR: cuidador, RESOLUCION: resolucion },
  })
}

export function useBandejaAgencia() {
  const { sesion } = useSesion()
  const clave = ['bandeja-agencia', sesion?.usuario.id]
  const { data: pendientes } = useQuery<PendienteApi[]>({
    queryKey: clave,
    enabled: sesion?.rol === 'agencia',
    initialData: [],
    staleTime: Infinity,
    gcTime: Infinity,
    queryFn: async () => [],
  })
  return { clave, pendientes }
}
