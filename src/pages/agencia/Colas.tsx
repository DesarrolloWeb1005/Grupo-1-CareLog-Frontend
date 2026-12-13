import { useState } from 'react'
import { Button, Card, Estado, Flag, IGrid, IconCard, Icon, Meta, PageHeader, Section, Stats, Tile, useToast } from '../../components/ui'
import { ejecutarLiberacion, obtenerColas, reintentarTrabajo, reintentarTrabajoEjemplo } from '../../servicios/sistema'
import { useAsync } from '../../lib/useAsync'
import { AccionPorId } from './AccionPorId'

/** Colas de trabajo. Steve (S6): `POST /care-records/ai-jobs/:id/retry` para reintentar un trabajo fallido. */
export function Colas() {
  const toast = useToast()
  const { datos, cargando, error, recargar } = useAsync(obtenerColas)
  const [reintentando, setReintentando] = useState<string | null>(null)
  const [ejecutando, setEjecutando] = useState(false)

  if (cargando && !datos) return <Estado tipo="cargando" />
  if (error || !datos) return <Estado tipo="error" detalle={error ?? undefined} accion={<Button sm icon="refresh" onClick={recargar}>Reintentar</Button>} />

  const reintentar = async (id: string) => {
    setReintentando(id)
    try {
      await reintentarTrabajoEjemplo(id)
      toast('Reintentando', 'refresh')
      recargar()
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo reintentar', 'alert')
    } finally {
      setReintentando(null)
    }
  }

  return (
    <>
      <PageHeader title="Colas" />
      <AccionPorId titulo="Reintentar trabajo de IA" campo="ID del trabajo" icono="refresh"
        ayuda="Usa el trabajoId que se devuelve al cerrar la visita. El trabajo debe estar en estado FALLIDO."
        ejecutar={async id => {
          const trabajo = await reintentarTrabajo(id)
          return `${trabajo.trabajoId} · ${trabajo.estado === 'EN_COLA' ? 'En cola' : trabajo.estado}`
        }}
      />
      <p className="sub">Colas, trabajos y liberaciones de ejemplo.</p>
      <IGrid min={200}>
        {datos.colas.map((c) => (
          <div key={c.nombre} className="icard col">
            <span className="row" style={{ width: '100%' }}>
              <span className={`ti ${c.fallidos ? 'bad' : 'ok'}`}><Icon name={c.icono} size="l" /></span>
              <b className="mono grow" style={{ fontSize: '.8125rem' }}>{c.nombre}</b>
              {c.fallidos ? <Flag tone="bad" icon="x">{c.fallidos}</Flag> : <Flag tone="ok" icon="check">0</Flag>}
            </span>
            <span className="meta" style={{ margin: 0 }}><Meta icon="clock">{c.espera} espera</Meta><Meta icon="activity">{c.activos} activos</Meta></span>
          </div>
        ))}
      </IGrid>

      <Section title="Últimos trabajos" icon="list">
        <IGrid min={260}>
          {datos.trabajos.map((t) => (
            <IconCard
              key={t.id}
              icon={t.icono}
              tone={t.tono}
              title={t.titulo}
              sub={t.detalle}
              onClick={t.fallido && !reintentando ? () => reintentar(t.id) : undefined}
              right={t.fallido ? <Flag tone="bad" icon="refresh">{reintentando === t.id ? 'Reintentando…' : 'Simular reintento'}</Flag> : undefined}
            />
          ))}
        </IGrid>
      </Section>

      <Section title="Liberación de pagos" icon="clock">
        <Card>
          <div className="split" style={{ alignItems: 'center' }}>
            <Stats cols3>
              <Tile icon="clock" value={datos.liberacion.frecuencia} label="frecuencia" tone="neu" />
              <Tile icon="check" value={datos.liberacion.liberados} label="liberados 08:00" />
              <Tile icon="cal" value={datos.liberacion.proxima} label="próxima" tone="neu" />
            </Stats>
            <Button block icon="bolt" cargando={ejecutando} disabled={ejecutando} onClick={async () => { setEjecutando(true); const r = await ejecutarLiberacion(); setEjecutando(false); toast(`${r.liberados} liberados en la simulación`) }}>Simular liberación</Button>
          </div>
        </Card>
      </Section>
    </>
  )
}
