import { useNavigate } from 'react-router'
import { Button, Card, Estado, IGrid, IconCard, Icon, PageHeader, Section, Stats, Tile } from '../../components/ui'
import { obtenerPanel, usePendientes } from '../../servicios/agencia'
import { useAsync } from '../../lib/useAsync'
import { contarPendientes, tonoPendiente } from '../../lib/pendientes'
import { dinero } from '../../lib/pagos'
import { COLORES_RESUMEN, RESUMEN_HOY } from '../../mocks/agencia'

/** Panel de la agencia. Steve (S5): contadores y turnos del día cuando el backend los publique. */
export function Panel() {
  const navegar = useNavigate()
  const panel = useAsync(obtenerPanel)
  const pendientes = usePendientes()

  if (panel.cargando) return <Estado tipo="cargando" />
  if (panel.error || !panel.datos) return <Estado tipo="error" detalle={panel.error ?? undefined} accion={<Button sm icon="refresh" onClick={panel.recargar}>Reintentar</Button>} />

  const conteo = contarPendientes(pendientes)
  const ir = (filtro: string, id?: string) => navegar('/agencia/pendientes', { state: { filtro, id } })
  const urgentes = pendientes.slice(0, 4)

  return (
    <>
      <PageHeader title="Panel" actions={<span className="sub">Actualizado hace 12 s</span>} />

      <Card tint hero>
        <div className="row">
          <span className="ti ok"><Icon name="lock" size="xl" /></span>
          <div className="grow"><div className="sub">Dinero bloqueado</div><div className="big">{dinero(panel.datos.bloqueado)}</div></div>
          <Button variante="pri" icon="inbox" onClick={() => ir('all')}>Ver pendientes</Button>
        </div>
      </Card>

      <Section title="Por revisar" icon="inbox">
        <Stats>
          <Tile icon="shield" value={conteo.audit} label="auditorías" tone="warn" onClick={() => ir('audit')} />
          <Tile icon="scale" value={conteo.disp} label="disputas" tone="warn" onClick={() => ir('disp')} />
          <Tile icon="alert" value={conteo.risk} label="alertas de riesgo" tone="warn" onClick={() => ir('risk')} />
          <Tile icon="cpu" value={panel.datos.trabajosFallidos} label="trabajo fallido" tone="bad" onClick={() => navegar('/agencia/colas')} />
        </Stats>
      </Section>

      <Section title={`Hoy · ${panel.datos.turnosHoy} turnos`} icon="activity" action={<Button variante="ghost" sm onClick={() => navegar('/agencia/en-vivo')}>En vivo <Icon name="chev" size="s" /></Button>}>
        <Card>
          <div className="stackbar">{RESUMEN_HOY.map(([, n], i) => <i key={i} style={{ flex: n, background: COLORES_RESUMEN[i] }} />)}</div>
          <div style={{ marginTop: 16 }}>
            <Stats>{RESUMEN_HOY.map(([icono, n, etiqueta]) => <Tile key={etiqueta} icon={icono} value={n} label={etiqueta} />)}</Stats>
          </div>
        </Card>
      </Section>

      <Section title="Urgente" icon="bolt">
        {urgentes.length === 0 ? <Estado tipo="vacio" titulo="Nada urgente" detalle="La bandeja está al día." /> : (
          <IGrid min={300}>
            {urgentes.map((p) => <IconCard key={p.id} icon={p.icono} tone={tonoPendiente(p)} title={p.titulo} sub={`${p.id} · ${p.hace}`} onClick={() => ir(p.tipo, p.id)} right={<b>{dinero(p.monto)}</b>} />)}
          </IGrid>
        )}
      </Section>
    </>
  )
}
