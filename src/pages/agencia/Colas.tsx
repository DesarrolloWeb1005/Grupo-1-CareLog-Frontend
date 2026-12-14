import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card, Estado, Flag, Note, PageHeader } from '../../components/ui'
import { useSesion } from '../../context/SesionContext'
import { listarTrabajosIa, type EstadoTrabajo } from '../../servicios/trabajosIa'
import { reintentarTrabajo } from '../../servicios/sistema'
import { estadoColas } from '../../servicios/operaciones'
import { useConsulta } from '../../lib/useConsulta'
import { fechas } from '../../lib/fechas'
import { AccionPorId } from './AccionPorId'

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
      <details open={consulta.isError || undefined}>
        <summary>Reintentar por ID</summary>
        <AccionPorId titulo="Reintentar trabajo de IA" campo="ID del trabajo de IA" icono="refresh"
          ayuda="Usa el ID que recibe el cuidador al cerrar la visita si el trabajo fallido no aparece en la lista."
          ejecutar={async id => {
            try {
              const trabajo = await reintentarTrabajo(id)
              return `Trabajo ${trabajo.trabajoId} · ${etiquetas[trabajo.estado]}`
            } finally {
              void cliente.invalidateQueries({ queryKey: clave })
            }
          }}
        />
      </details>
      <OtrasColas />
    </>
  )
}

function OtrasColas() {
  const colas = useConsulta('agencia-colas', estadoColas, 30_000)
  if (colas.isPending) return <Estado tipo="cargando" />
  if (colas.error) return <Estado tipo="error" detalle={colas.error.message} />
  const { LIQUIDACION: l, RIESGO: r, AVISOS: a } = colas.data
  return (
    <>
      <Card>
        <div className="row wrap"><b className="grow">Liquidación de pagos</b><Flag tone={l.ACTIVA ? 'ok' : 'warn'}>{l.ACTIVA ? 'Activa, cada hora' : 'Desactivada'}</Flag></div>
        <p className="sub">{l.LISTOS} listos · {l.EN_ESPERA} en espera de 24 h</p>
        <p className="sub">Retenidos: {l.POR_IA} sin procesar por la IA · {l.POR_REVISION} en revisión · {l.POR_DISPUTA} en disputa</p>
      </Card>
      <Card>
        <b>Riesgo de turnos</b>
        <p className="sub">{r.ALERTAS} alertas{r.ULTIMO_CALCULO ? ` · último cálculo ${fechas.completa(r.ULTIMO_CALCULO)}` : ''}</p>
      </Card>
      <Card>
        <b>Avisos en la aplicación</b>
        <p className="sub">{a.TOTAL} para ti{a.ULTIMO ? ` · último ${fechas.completa(a.ULTIMO)}` : ''}</p>
      </Card>
    </>
  )
}
