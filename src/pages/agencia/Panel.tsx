import { useNavigate } from 'react-router'
import { Button, Card, Estado, IGrid, IconCard, Icon, PageHeader, Section, Stats, Tile } from '../../components/ui'
import { obtenerPanel, usePendientes } from '../../servicios/agencia'
import { useAsync } from '../../lib/useAsync'
import { contarPendientes, tonoPendiente } from '../../lib/pendientes'
import { dinero } from '../../lib/pagos'
import { useBandejaAgencia } from '../../servicios/pendientesApi'

export function Panel() {
  const navegar = useNavigate()
  const panel = useAsync(obtenerPanel)
  const pendientes = usePendientes()
  const { pendientes: bandeja } = useBandejaAgencia()

  if (panel.cargando) return <Estado tipo="cargando" />
  if (panel.error || !panel.datos) return <Estado tipo="error" detalle={panel.error ?? undefined} accion={<Button sm icon="refresh" onClick={panel.recargar}>Reintentar</Button>} />

  const conteo = contarPendientes(pendientes)
  const ir = (filtro: string, id?: string) => navegar('/agencia/pendientes', { state: { filtro, id } })
  const urgentes = pendientes.slice(0, 4)

  return (
    <>
      <PageHeader title="Panel" />
      <Section title="Bandeja de esta sesión" icon="inbox">
        <Stats>
          <Tile icon="shield" value={bandeja.filter(p => p.tipo === 'registro').length} label="registros de cuidado" onClick={() => ir('all')} />
          <Tile icon="scale" value={bandeja.filter(p => p.tipo === 'disputa').length} label="disputas" onClick={() => ir('all')} />
        </Stats>
      </Section>
      <p className="sub">Resumen de la agencia con datos de ejemplo.</p>

      <Card tint hero>
        <div className="row">
          <span className="ti ok"><Icon name="lock" size="xl" /></span>
          <div className="grow"><div className="sub">Dinero bloqueado</div><div className="big">{dinero(panel.datos.bloqueado)}</div></div>
          <Button variante="pri" icon="inbox" onClick={() => ir('all')}>Ver bandeja</Button>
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
          <div className="stackbar">{panel.datos.resumen.map(({ etiqueta, cantidad, color }) => <i key={etiqueta} style={{ flex: cantidad, background: color }} />)}</div>
          <div style={{ marginTop: 16 }}>
            <Stats>{panel.datos.resumen.map(({ icono, cantidad, etiqueta }) => <Tile key={etiqueta} icon={icono} value={cantidad} label={etiqueta} />)}</Stats>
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
