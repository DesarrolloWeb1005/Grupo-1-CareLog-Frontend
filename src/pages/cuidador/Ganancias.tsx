import { useState } from 'react'
import { Button, Card, Chip, Estado, Flag, IGrid, Icon, Modal, Note, PageHeader, Section, Stats, Textarea, Tile, useToast } from '../../components/ui'
import { abrirDisputaCuidador, obtenerGanancias, retirar } from '../../servicios/turnoEnCurso'
import { useAsync } from '../../lib/useAsync'
import { dinero } from '../../lib/pagos'
import type { Movimiento } from '../../mocks/cuenta'

const MOTIVOS = ['La nota fue rechazada sin motivo', 'El pago está incorrecto', 'El cliente canceló sin avisar', 'Otro']

/**
 * Ganancias: saldo, retenido vs. liberado, gráfica semanal y movimientos. Los turnos completados dentro de la
 * ventana de 24 h se pueden disputar. Steve (S4): `POST /disputes`; ganancias/ledger no tienen endpoint todavía.
 */
export function Ganancias() {
  const toast = useToast()
  const { datos, cargando, error, recargar } = useAsync(obtenerGanancias)
  const [filtro, setFiltro] = useState<'todos' | 'liberado' | 'retenido'>('todos')
  const [disputando, setDisputando] = useState<Movimiento | null>(null)
  const [motivo, setMotivo] = useState(MOTIVOS[0])
  const [detalle, setDetalle] = useState('')
  const [ocupado, setOcupado] = useState(false)

  if (cargando) return <Estado tipo="cargando" />
  if (error || !datos) return <Estado tipo="error" detalle={error ?? undefined} accion={<Button sm icon="refresh" onClick={recargar}>Reintentar</Button>} />

  const visibles = datos.movimientos.filter((m) => filtro === 'todos' || (filtro === 'liberado' ? m.tono === 'ok' : m.tono !== 'ok' && m.id !== 'retiro'))
  const maximo = Math.max(...datos.semana.map(([, v]) => v))

  const enviarDisputa = async () => {
    if (!disputando) return
    setOcupado(true)
    await abrirDisputaCuidador(disputando.id, motivo, detalle)
    setOcupado(false)
    toast('Disputa abierta', 'scale')
    setDisputando(null)
    setDetalle('')
  }

  return (
    <>
      <PageHeader title="Ganancias" actions={<Button variante="pri" icon="upload" onClick={async () => { await retirar(datos.disponible); toast(`Retiro de ${dinero(datos.disponible)} enviado`, 'upload') }}>Retirar {dinero(datos.disponible)}</Button>} />
      <Stats>
        <Tile icon="wallet" value={dinero(datos.disponible)} label="disponible" />
        <Tile icon="lock" value={dinero(datos.en24h)} label="en 24 h" tone="neu" />
        <Tile icon="alert" value={dinero(datos.enRevision)} label="en revisión" tone="warn" />
        <Tile icon="activity" value={`$${datos.mes.toLocaleString('en-US')}`} label="diciembre" />
      </Stats>

      <Section title="Esta semana" icon="activity">
        <Card>
          <div className="row between" style={{ marginBottom: 16 }}><span className="sub">7 – 13 dic</span><b style={{ fontSize: '1.25rem' }}>{dinero(datos.totalSemana)}</b></div>
          <div className="sbars">
            {datos.semana.map(([dia, valor], i) => (
              <div key={dia}>
                <span style={{ fontWeight: 600, color: 'var(--text)' }}>{valor ? `$${valor}` : ''}</span>
                <i className={i === 0 ? 'on' : ''} style={{ height: Math.max(6, (valor / maximo) * 140) }} />
                {dia}
              </div>
            ))}
          </div>
        </Card>
      </Section>

      <Section
        title="Movimientos"
        icon="list"
        action={<div className="chips">{(['todos', 'liberado', 'retenido'] as const).map((f) => <Chip key={f} activo={filtro === f} onClick={() => setFiltro(f)}>{f[0].toUpperCase() + f.slice(1)}</Chip>)}</div>}
      >
        {visibles.length === 0 ? <Estado tipo="vacio" titulo="Sin movimientos en este filtro" /> : (
          <IGrid min={260}>
            {visibles.map((m) => (
              <div key={m.id} className="icard col">
                <span className="row" style={{ width: '100%' }}>
                  <span className={`ti ${m.tono}`}><Icon name={m.icono} size="l" /></span>
                  <span className="grow"><b>{m.titulo}</b><span className="sub" style={{ display: 'block' }}>{m.detalle}</span></span>
                  <b>{m.monto}</b>
                </span>
                {m.disputable && (
                  <span className="row between" style={{ width: '100%' }}>
                    <Flag tone="warn" icon="clock">Quedan {m.disputable.restante}</Flag>
                    <Button sm icon="scale" onClick={() => setDisputando(m)}>Disputar</Button>
                  </span>
                )}
              </div>
            ))}
          </IGrid>
        )}
      </Section>

      <Modal abierto={!!disputando} titulo="Abrir disputa" subtitulo={disputando ? `${disputando.id} · el pago queda retenido` : ''} icono="scale" onCerrar={() => setDisputando(null)}>
        <div style={{ margin: '14px 0' }}><Note icon="clock">Solo puedes disputar durante las 24 h previas a la liquidación. Quedan <b>{disputando?.disputable?.restante}</b>.</Note></div>
        <div className="ilab"><Icon name="list" size="s" />Motivo</div>
        <div className="chips">{MOTIVOS.map((m) => <Chip key={m} activo={motivo === m} onClick={() => setMotivo(m)}>{m}</Chip>)}</div>
        <div className="ilab"><Icon name="pen" size="s" />Descripción</div>
        <Textarea etiqueta="Descripción de la disputa" rows={4} value={detalle} onChange={(e) => setDetalle(e.target.value)} placeholder="Cuéntanos qué pasó" />
        <div className="iact">
          <Button onClick={() => setDisputando(null)}>Cancelar</Button>
          <Button variante="dsolid" icon="send" cargando={ocupado} disabled={detalle.trim().length < 10} onClick={enviarDisputa}>Enviar disputa</Button>
        </div>
      </Modal>
    </>
  )
}
