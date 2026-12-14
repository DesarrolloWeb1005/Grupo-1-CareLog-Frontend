import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button, Estado, IGrid, IconCard, Note, PageHeader, Section, Stats, Tile, useToast } from '../../components/ui'
import { ModalTarjeta } from '../../components/ModalTarjeta'
import { obtenerResumenPagos } from '../../servicios/turnos'
import { useFamiliaQuery } from './useFamiliaQuery'
import { dinero } from '../../lib/pagos'
import { fechas } from '../../lib/fechas'

const MOVIMIENTOS: Record<string, [string, string, 'ok' | 'neu' | 'bad']> = {
  ESCROW_HOLD: ['Retención', 'lock', 'neu'],
  ESCROW_RELEASE: ['Retención liberada', 'refresh', 'ok'],
  PAYOUT: ['Pago al cuidador', 'check', 'ok'],
  REFUND: ['Reembolso', 'wallet', 'ok'],
  PENALTY: ['Penalización', 'x', 'bad'],
  ADJUSTMENT: ['Ajuste', 'pen', 'neu'],
}

export function Pagos() {
  const navegar = useNavigate()
  const toast = useToast()
  const { datos, cargando, error, recargar } = useFamiliaQuery('pagos', obtenerResumenPagos)
  const [agregando, setAgregando] = useState(false)

  if (cargando) return <Estado tipo="cargando" />
  if (error || !datos) {
    return <Estado tipo="error" detalle={error ?? undefined} accion={<Button sm icon="refresh" onClick={recargar}>Reintentar</Button>} />
  }
  const predeterminado = datos.metodos.find(m => m.predeterminada)

  return (
    <>
      <PageHeader title="Pagos" actions={<Button icon="plus" onClick={() => setAgregando(true)}>Agregar método</Button>} />

      {!predeterminado && (
        <Note tone="warn" icon="alert">Agregá una tarjeta predeterminada para preparar los cobros de los turnos.</Note>
      )}

      <Stats>
        <Tile icon="lock" value={dinero(datos.RETENIDO)} label={`retenido · ${datos.TURNOS_RETENIDOS.length} turnos`} />
        <Tile icon="check" value={dinero(datos.PAGADO_MES)} label="pagado este mes" />
        <Tile icon="x" value={dinero(datos.PENALIZACIONES)} label="penalizaciones" tone="bad" />
        <Tile icon="wallet" value={predeterminado ? [predeterminado.tipo, predeterminado.ultimos4 && `•••• ${predeterminado.ultimos4}`].filter(Boolean).join(' ') : 'Sin tarjeta'} label="predeterminada" tone="neu" />
      </Stats>

      <Section title="Métodos de pago" icon="wallet">
        {datos.metodos.length === 0 && <Estado tipo="vacio" titulo="Aún no tienes métodos de pago" />}
        <IGrid min={250}>
          {datos.metodos.map(m => (
            <div key={m.id} className="issue50-metodo">
              <div>
                <b>{m.tipo}{m.ultimos4 && ` •••• ${m.ultimos4}`}</b>
                <div className="sub">{m.predeterminada ? 'Método predeterminado' : 'Método guardado'}</div>
              </div>
            </div>
          ))}
        </IGrid>
      </Section>

      <Section title="Dinero retenido" icon="clock">
        <Note icon="clock">El dinero se retiene cuando un cuidador toma el turno y se cobra 24 horas después del cierre, si no hay disputa ni revisión pendiente de la agencia.</Note>
        {datos.TURNOS_RETENIDOS.length === 0 && <Estado tipo="vacio" titulo="No hay dinero retenido" />}
        <IGrid min={260}>
          {datos.TURNOS_RETENIDOS.map(t => (
            <IconCard key={t.ID_TURNO} icon="lock" tone="neu" title={t.TITULO}
              sub={t.ESTADO === 'COMPLETED' ? 'Cierre completado' : t.ESTADO === 'IN_PROGRESS' ? 'En curso' : 'Aún no empieza'}
              onClick={() => navegar(`/familia/turnos/${t.ID_TURNO}`)} right={<b>{dinero(t.MONTO)}</b>} />
          ))}
        </IGrid>
      </Section>

      <Section title="Movimientos" icon="list">
        {datos.MOVIMIENTOS.length === 0 && <Estado tipo="vacio" titulo="Aún no hay movimientos" />}
        <IGrid min={260}>
          {datos.MOVIMIENTOS.map(m => {
            const [titulo, icono, tono] = MOVIMIENTOS[m.TIPO] ?? [m.TIPO, 'list', 'neu']
            return <IconCard key={m.ID_ASIENTO} icon={icono} tone={tono} title={titulo}
              sub={[fechas.completa(m.FECHA_HORA), m.TITULO].filter(Boolean).join(' · ')} right={<b>{dinero(m.MONTO)}</b>} />
          })}
        </IGrid>
      </Section>

      <ModalTarjeta abierto={agregando} onCerrar={() => setAgregando(false)} onGuardado={() => {
        setAgregando(false)
        recargar()
        toast('Método de pago guardado', 'check')
      }} />
    </>
  )
}
