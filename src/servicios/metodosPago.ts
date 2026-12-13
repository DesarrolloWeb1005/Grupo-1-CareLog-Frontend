import { api } from './api'

interface MetodoPagoApi {
  ID_METODO_PAGO: string
  TIPO: 'TARJETA' | 'TRANSFERENCIA'
  ULTIMOS_4: string | null
  PREDETERMINADO: boolean
}

export interface MetodoPago {
  id: string
  tipo: string
  ultimos4: string | null
  predeterminada: boolean
}

export async function listarMetodosPago(signal?: AbortSignal): Promise<MetodoPago[]> {
  const metodos = await api<MetodoPagoApi[]>('/payment-methods', { signal })
  return metodos.map(m => ({
    id: m.ID_METODO_PAGO,
    tipo: m.TIPO === 'TARJETA' ? 'Tarjeta' : 'Transferencia',
    ultimos4: m.ULTIMOS_4,
    predeterminada: m.PREDETERMINADO,
  }))
}

export function registrarMetodoPago(token: string, ultimos4: string, predeterminada: boolean) {
  return api<MetodoPagoApi>('/payment-methods', {
    method: 'POST',
    body: {
      TIPO: 'TARJETA',
      TOKEN_PROVEEDOR: token,
      ULTIMOS_4: ultimos4 || undefined,
      PREDETERMINADO: predeterminada,
    },
  })
}
