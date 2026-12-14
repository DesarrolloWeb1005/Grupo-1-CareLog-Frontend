import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card, Estado, Flag, Note, PageHeader } from '../../components/ui'
import { useSesion } from '../../context/SesionContext'
import { listarTrabajosIa, reintentarTrabajo, type EstadoTrabajo } from '../../servicios/trabajosIa'

const etiquetas: Record<EstadoTrabajo, string> = {
  EN_COLA: 'En cola', PROCESANDO: 'Procesando', COMPLETADO: 'Completado', FALLIDO: 'Fallido',
}

export function Colas() {
  const { sesion } = useSesion()
  const cliente = useQueryClient()
  const clave = ['trabajos-ia', sesion?.usuario.id]
  const consulta = useQuery({
    queryKey: clave,
    queryFn: ({ signal }) => listarTrabajosIa(signal),
    refetchInterval: 15_000,
  })
  const reintento = useMutation({
    mutationFn: reintentarTrabajo,
    onSettled: () => cliente.invalidateQueries({ queryKey: clave }),
  })

  return (
    <>
      <PageHeader title="Colas de IA" actions={<Button icon="refresh" onClick={() => void consulta.refetch()}>Actualizar</Button>} />
      {consulta.isPending && <Estado tipo="cargando" />}
      {consulta.error && <Estado tipo="error" detalle={consulta.error.message} />}
      {consulta.data && !consulta.data.procesamientoAutomatico && (
        <Note tone="warn">El procesamiento automático está inactivo. Los reintentos quedan en cola hasta que se habilite.</Note>
      )}
      {reintento.error && <p role="alert">{reintento.error.message}</p>}
      {reintento.isSuccess && <p role="status">Reintento registrado. El trabajo quedó en cola.</p>}
      {consulta.data?.trabajos.length === 0 && <Estado tipo="vacio" titulo="No hay trabajos de IA para tu agencia" />}
      {consulta.data?.trabajos.map(trabajo => (
        <Card key={trabajo.ID_TRABAJO}>
          <div className="row wrap">
            <b className="grow">Trabajo de IA</b>
            <Flag tone={trabajo.ESTADO === 'FALLIDO' ? 'bad' : trabajo.ESTADO === 'COMPLETADO' ? 'ok' : 'neu'}>
              {etiquetas[trabajo.ESTADO]}
            </Flag>
            {trabajo.ESTADO === 'FALLIDO' && (
              <Button sm icon="refresh" disabled={reintento.isPending}
                cargando={reintento.isPending && reintento.variables === trabajo.ID_TRABAJO}
                onClick={() => reintento.mutate(trabajo.ID_TRABAJO)}>Reintentar</Button>
            )}
          </div>
          <p className="sub">Trabajo <code>{trabajo.ID_TRABAJO}</code></p>
          <p className="sub">Registro <code>{trabajo.ID_REGISTRO}</code> · {trabajo.INTENTOS} intentos</p>
        </Card>
      ))}
      {!!consulta.data?.trabajos.length && <p className="sub">Se muestran hasta los últimos 50 trabajos.</p>}
    </>
  )
}
