import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card, Estado, Flag, IGrid, Icon, Meta, Note, PageHeader, Section, Stats, Tile, useToast } from '../../components/ui'
import { useSesion } from '../../context/SesionContext'
import { listarTrabajosIa, type EstadoTrabajo } from '../../servicios/trabajosIa'
import { useAsync } from '../../lib/useAsync'
import { ejecutarLiberacion, obtenerColas, reintentarTrabajo } from '../../servicios/sistema'
import { useState } from 'react'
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
  const toast = useToast()
  const { datos, cargando, error, recargar } = useAsync(obtenerColas)
  const [ejecutando, setEjecutando] = useState(false)

  async function liberar() {
    setEjecutando(true)
    try {
      const resultado = await ejecutarLiberacion()
      toast(`${resultado.liberados} liberados en la simulación`)
    } finally {
      setEjecutando(false)
    }
  }

  return (
    <Section title="Otras colas" icon="list">
      <p className="sub">Datos de ejemplo de las colas de pagos, riesgo y avisos.</p>
      {cargando && <Estado tipo="cargando" />}
      {error && <Estado tipo="error" detalle={error} accion={<Button sm onClick={recargar}>Reintentar</Button>} />}
      {datos && (
        <>
          <IGrid min={200}>
            {datos.colas.filter(cola => cola.nombre !== 'shift-check-out').map(cola => (
              <div key={cola.nombre} className="icard col">
                <span className="row">
                  <span className="ti ok"><Icon name={cola.icono} size="l" /></span>
                  <b className="mono grow">{cola.nombre}</b>
                  <Flag tone={cola.fallidos ? 'bad' : 'ok'}>{cola.fallidos}</Flag>
                </span>
                <span className="meta"><Meta icon="clock">{cola.espera} en espera</Meta><Meta icon="activity">{cola.activos} activos</Meta></span>
              </div>
            ))}
          </IGrid>
          <Section title="Liberación de pagos" icon="clock">
            <Card>
              <Stats cols3>
                <Tile icon="clock" value={datos.liberacion.frecuencia} label="frecuencia" tone="neu" />
                <Tile icon="check" value={datos.liberacion.liberados} label="liberados 08:00" />
                <Tile icon="cal" value={datos.liberacion.proxima} label="próxima" tone="neu" />
              </Stats>
              <Button icon="bolt" cargando={ejecutando} disabled={ejecutando} onClick={() => void liberar()}>
                Simular liberación
              </Button>
            </Card>
          </Section>
        </>
      )}
    </Section>
  )
}
