import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card, Icon } from '../ui'
import { api } from '../../servicios/api'
import { useSesion } from '../../context/SesionContext'

interface Notificacion {
  ID_NOTIFICACION: string
  TIPO: string
  MENSAJE: string
  FECHA_HORA: string
  LEIDA: boolean
}

const fecha = new Intl.DateTimeFormat('es-HN', {
  dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Tegucigalpa',
})

export function CampanaAvisos() {
  const [abierta, setAbierta] = useState(false)
  const cliente = useQueryClient()
  const { sesion } = useSesion()
  const queryKey = ['notificaciones', sesion?.usuario.id] as const
  const consulta = useQuery({
    queryKey, enabled: Boolean(sesion), refetchInterval: 30_000,
    queryFn: ({ signal }) => api<Notificacion[]>('/notifications', { signal }),
  })
  const avisos = consulta.data ?? []
  const raiz = useRef<HTMLDivElement>(null)
  const sinLeer = avisos.filter((a) => !a.LEIDA).length
  const marcar = useMutation({
    mutationFn: async (ids: string[]) => {
      const resultados = await Promise.allSettled(ids.map(id =>
        api(`/notifications/${id}/read`, { method: 'PUT' }),
      ))
      const fallo = resultados.find(r => r.status === 'rejected')
      if (fallo) throw fallo.reason
    },
    onSettled: () => cliente.invalidateQueries({ queryKey }),
  })

  useEffect(() => {
    if (!abierta) return
    const fuera = (e: MouseEvent) => !raiz.current?.contains(e.target as Node) && setAbierta(false)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setAbierta(false)
    document.addEventListener('mousedown', fuera)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', fuera)
      document.removeEventListener('keydown', esc)
    }
  }, [abierta])

  return (
    <div ref={raiz} style={{ position: 'relative' }}>
      <button
        type="button"
        className="ib"
        aria-label={sinLeer ? `Avisos: ${sinLeer} sin leer` : 'Avisos'}
        aria-expanded={abierta}
        onClick={() => setAbierta((v) => !v)}
      >
        <Icon name="bell" />
        {sinLeer > 0 && <span className="dt" />}
      </button>

      {abierta && (
        <Card hi style={{ position: 'absolute', right: 0, top: 48, width: 340, zIndex: 20, padding: 14 }}>
          <div className="row between" style={{ marginBottom: 6 }}>
            <b>Avisos</b>
            <Button variante="ghost" sm disabled={!sinLeer || marcar.isPending} onClick={() => marcar.mutate(avisos.filter(a => !a.LEIDA).map(a => a.ID_NOTIFICACION))}>
              Marcar todos
            </Button>
          </div>
          {consulta.isPending && <div className="sub" role="status">Cargando avisos…</div>}
          {consulta.isError && <div role="alert">{consulta.error.message} <Button sm onClick={() => void consulta.refetch()}>Reintentar</Button></div>}
          {marcar.isError && <div role="alert">{marcar.error instanceof Error ? marcar.error.message : 'No se pudo marcar el aviso.'}</div>}
          {consulta.isSuccess && avisos.length === 0 && <div className="sub" style={{ padding: 12 }}>No tienes avisos.</div>}
          {avisos.map((a) => (
            <button type="button" key={a.ID_NOTIFICACION} className="li click" disabled={a.LEIDA || marcar.isPending} onClick={() => marcar.mutate([a.ID_NOTIFICACION])} style={{ opacity: a.LEIDA ? 0.6 : 1, width: '100%', textAlign: 'left' }}>
              <span className={`ti ${a.LEIDA ? 'neu' : 'ok'}`} style={{ width: 30, display: 'grid', placeItems: 'center' }}>
                <Icon name="bell" size="l" />
              </span>
              <div className="grow">
                <b style={{ fontSize: '.9rem' }}>{a.TIPO.replaceAll('_', ' ').toLowerCase()}</b>
                <div className="sub">{a.MENSAJE}</div>
              </div>
              <span className="sub">{fecha.format(new Date(a.FECHA_HORA))}</span>
            </button>
          ))}
        </Card>
      )}
    </div>
  )
}
