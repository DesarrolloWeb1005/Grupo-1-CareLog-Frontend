import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Button, Card, Chip, Estado, IGrid, IconCard, Modal, Note, PageHeader, Section, Stats, Textarea, Tile, useToast } from '../../components/ui'
import { abrirDisputaCuidador } from '../../servicios/turnoEnCurso'
import { obtenerGananciasApi } from '../../servicios/consultas'
import { useConsulta } from '../../lib/useConsulta'
import { dinero } from '../../lib/pagos'
import { ModalRetiro } from '../../components/ModalRetiro'
import { fechas } from '../../lib/fechas'

const MOTIVOS = ['La nota fue rechazada sin motivo', 'El pago está incorrecto', 'El cliente canceló sin avisar', 'Otro']
const TIPOS: Record<string, [string, string, 'ok' | 'neu' | 'warn']> = {
  PAYOUT: ['Pago liberado', 'check', 'ok'],
  WITHDRAWAL: ['Retiro', 'upload', 'neu'],
  PENALTY: ['Penalización', 'x', 'warn'],
  ADJUSTMENT: ['Ajuste', 'pen', 'neu'],
}

export function Ganancias() {
  const toast = useToast()
  const consulta = useConsulta('ganancias', obtenerGananciasApi, 30_000)
  const [disputando, setDisputando] = useState<{ id: string; titulo: string } | null>(null)
  const [motivo, setMotivo] = useState(MOTIVOS[0])
  const [detalle, setDetalle] = useState('')
  const [retirando, setRetirando] = useState(false)
  const [ultimaDisputa, setUltimaDisputa] = useState<{ ID_DISPUTA: string; ID_TURNO: string } | null>(null)
  const disputa = useMutation({
    mutationFn: () => abrirDisputaCuidador(disputando!.id, motivo, detalle),
    onSuccess: resultado => {
      setUltimaDisputa(resultado)
      toast('Disputa abierta', 'scale')
      setDisputando(null)
      setDetalle('')
      void consulta.refetch()
    },
  })
  const maxDetalle = 150 - motivo.length - 2

  if (consulta.isPending) return <Estado tipo="cargando" />
  if (consulta.error) return <Estado tipo="error" detalle={consulta.error.message} accion={<Button sm icon="refresh" onClick={() => void consulta.refetch()}>Reintentar</Button>} />
  const datos = consulta.data
  const maximo = Math.max(1, ...datos.SEMANA.map(d => d.MONTO))
  const hoy = fechas.clave(Date.now())

  return (
    <>
      <PageHeader title="Ganancias" actions={
        <Button variante="pri" icon="upload" disabled={datos.SALDO <= 0} onClick={() => setRetirando(true)}>Retirar {dinero(Math.max(0, datos.SALDO))}</Button>
      } />
      {retirando && <ModalRetiro disponible={datos.SALDO} onCerrar={() => setRetirando(false)} onEnviado={monto => {
        setRetirando(false)
        toast(`Retiro de ${dinero(monto)} registrado`, 'check')
        void consulta.refetch()
      }} />}
      {ultimaDisputa && (
        <div role="status">
          <Note tone="ok" icon="scale">
            Disputa abierta · ID <code>{ultimaDisputa.ID_DISPUTA}</code>
            <span className="sub"> · Turno {ultimaDisputa.ID_TURNO}</span>
          </Note>
        </div>
      )}

      <Stats>
        <Tile icon="wallet" value={dinero(datos.SALDO)} label="saldo" />
        <Tile icon="lock" value={dinero(datos.EN_24H)} label="en 24 h" tone="neu" />
        <Tile icon="alert" value={dinero(datos.EN_REVISION)} label="en revisión" tone="warn" />
        <Tile icon="activity" value={dinero(datos.MES)} label="este mes" />
      </Stats>

      <Section title="Esta semana" icon="activity">
        <Card>
          <div className="row between" style={{ marginBottom: 16 }}>
            <span className="sub">{fechas.corta(datos.SEMANA[0].FECHA)} – {fechas.corta(datos.SEMANA[6].FECHA)}</span>
            <b style={{ fontSize: '1.25rem' }}>{dinero(datos.SEMANA.reduce((s, d) => s + d.MONTO, 0))}</b>
          </div>
          <div className="sbars">
            {datos.SEMANA.map(d => (
              <div key={d.FECHA}>
                <span style={{ fontWeight: 600, color: 'var(--text)' }}>{d.MONTO ? dinero(d.MONTO) : ''}</span>
                <i className={fechas.clave(d.FECHA) === hoy ? 'on' : ''} style={{ height: Math.max(6, (d.MONTO / maximo) * 140) }} />
                {fechas.diaSemana(d.FECHA)}
              </div>
            ))}
          </div>
        </Card>
      </Section>

      <Section title="Por liberar" icon="lock">
        {datos.PENDIENTES.length === 0 ? <Estado tipo="vacio" titulo="No hay pagos pendientes" /> : (
          <IGrid min={260}>
            {datos.PENDIENTES.map(p => (
              <div key={p.ID_TURNO} className="icard col">
                <b>{p.TITULO}</b>
                <span className="sub">{p.DISPUTA_ABIERTA ? 'En disputa · el pago queda retenido hasta que la agencia resuelva' : p.EN_REVISION ? 'En revisión' : p.FECHA_LIQUIDABLE ? `Se libera ${fechas.completa(p.FECHA_LIQUIDABLE)}` : 'Pendiente'}</span>
                <b>{dinero(p.NETO)}</b>
                {!p.DISPUTA_ABIERTA && <Button sm icon="scale" onClick={() => { disputa.reset(); setDetalle(''); setDisputando({ id: p.ID_TURNO, titulo: p.TITULO }) }}>Abrir disputa</Button>}
              </div>
            ))}
          </IGrid>
        )}
      </Section>

      <Section title="Movimientos" icon="list">
        {datos.MOVIMIENTOS.length === 0 ? <Estado tipo="vacio" titulo="Aún no hay movimientos" /> : (
          <IGrid min={260}>
            {datos.MOVIMIENTOS.map(m => {
              const [titulo, icono, tono] = TIPOS[m.TIPO] ?? [m.TIPO, 'list', 'neu']
              return <IconCard key={m.ID_MOVIMIENTO} icon={icono} tone={tono} title={titulo}
                sub={[fechas.completa(m.FECHA_HORA), m.TITULO].filter(Boolean).join(' · ')} right={<b>{dinero(m.MONTO)}</b>} />
            })}
          </IGrid>
        )}
      </Section>

      <Modal abierto={!!disputando} titulo="Abrir disputa" subtitulo={disputando?.titulo} icono="scale" onCerrar={() => { if (!disputa.isPending) setDisputando(null) }}>
        <div style={{ margin: '14px 0' }}><Note icon="clock">El pago queda retenido hasta que la agencia resuelva.</Note></div>
        <div className="chips">{MOTIVOS.map(m => <Chip key={m} activo={motivo === m} onClick={() => setMotivo(m)}>{m}</Chip>)}</div>
        <Textarea etiqueta="Descripción de la disputa" rows={4} maxLength={maxDetalle} value={detalle} onChange={e => setDetalle(e.target.value)} placeholder="Cuéntanos qué pasó" />
        {disputa.error && <p role="alert">{disputa.error.message}</p>}
        <div className="iact">
          <Button disabled={disputa.isPending} onClick={() => setDisputando(null)}>Cancelar</Button>
          <Button variante="dsolid" icon="send" cargando={disputa.isPending} disabled={disputa.isPending || !detalle.trim() || detalle.trim().length > maxDetalle} onClick={() => disputa.mutate()}>Enviar disputa</Button>
        </div>
      </Modal>
    </>
  )
}
