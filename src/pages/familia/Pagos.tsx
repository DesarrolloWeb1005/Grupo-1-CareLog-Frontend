import { useNavigate } from 'react-router'
import { Button, Estado, IGrid, IconCard, Note, PageHeader, Section, Stats, Tile } from '../../components/ui'
import { obtenerResumenPagos } from '../../servicios/turnos'
import { useAsync } from '../../lib/useAsync'
import { calcularPago, dinero } from '../../lib/pagos'

/** Steve (S2): `GET /payment-methods` y `POST /payment-methods`; los movimientos no tienen endpoint todavía. */
export function Pagos() {
  const navegar = useNavigate()
  const { datos, cargando, error, recargar } = useAsync(obtenerResumenPagos)

  if (cargando) return <Estado tipo="cargando" />
  if (error || !datos) return <Estado tipo="error" detalle={error ?? undefined} accion={<Button sm icon="refresh" onClick={recargar}>Reintentar</Button>} />

  return (
    <>
      <PageHeader title="Pagos" actions={<Button icon="plus">Agregar método</Button>} />
      {!datos.tarjeta && <Note tone="warn" icon="alert">Agrega un método de pago: sin él, los cuidadores no podrán reclamar tus turnos.</Note>}
      <Stats>
        <Tile icon="lock" value={dinero(datos.retenido)} label={`retenido · ${datos.turnosRetenidos.length} turnos`} />
        <Tile icon="check" value={dinero(datos.pagadoMes)} label="pagado en diciembre" />
        <Tile icon="x" value={dinero(datos.penalizaciones)} label="penalizaciones" tone="bad" />
        <Tile icon="wallet" value={datos.tarjeta} label="tarjeta" tone="neu" />
      </Stats>

      <Section title="Se libera" icon="clock">
        <IGrid min={260}>
          {datos.turnosRetenidos.map((t) => (
            <IconCard
              key={t.id}
              icon={t.icono}
              tone={t.auditoria ? 'warn' : 'ok'}
              title={`${t.tipo} · ${t.para}`}
              sub={t.auditoria ? 'en revisión' : t.estado === 'COMPLETED' ? 'en 24 h' : t.estado === 'IN_PROGRESS' ? 'en curso' : 'aún no empieza'}
              onClick={() => navegar(`/familia/turnos/${t.id}`)}
              right={<b>{dinero(calcularPago(t).bruto)}</b>}
            />
          ))}
        </IGrid>
      </Section>

      <Section title="Movimientos" icon="list">
        <IGrid min={260}>
          {datos.movimientos.map((m, i) => <IconCard key={i} icon={m.icono} tone={m.tono} title={m.titulo} sub={m.detalle} right={<b>{dinero(m.monto)}</b>} />)}
        </IGrid>
      </Section>
    </>
  )
}
