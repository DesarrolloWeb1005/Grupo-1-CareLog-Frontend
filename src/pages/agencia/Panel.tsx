import { useNavigate } from 'react-router'
import { Button, Card, Estado, IGrid, IconCard, Icon, PageHeader, Section, Stats, Tile } from '../../components/ui'
import { listarTurnosApi, resumenAgencia } from '../../servicios/consultas'
import { useConsulta } from '../../lib/useConsulta'
import { dinero } from '../../lib/pagos'
import { fechas } from '../../lib/fechas'
import type { EstadoTurno } from '../../lib/estados'

const RESUMEN: [EstadoTurno, string, string, string][] = [
  ['PUBLISHED', 'send', 'Publicado', 'var(--line-2)'],
  ['CLAIMED', 'user', 'Asignado', 'var(--acc-2)'],
  ['IN_PROGRESS', 'pin', 'En curso', 'var(--acc)'],
  ['COMPLETED', 'check', 'Completado', 'var(--pri-text)'],
  ['SETTLED', 'dollar', 'Pagado', 'var(--text)'],
]

export function Panel() {
  const navegar = useNavigate()
  const panel = useConsulta('agencia-resumen', resumenAgencia, 30_000)
  const turnos = useConsulta('agencia-turnos', listarTurnosApi, 30_000)

  if (panel.isPending || turnos.isPending) return <Estado tipo="cargando" />
  const error = panel.error ?? turnos.error
  if (error || !panel.data || !turnos.data) return <Estado tipo="error" detalle={error?.message} accion={<Button sm icon="refresh" onClick={() => { void panel.refetch(); void turnos.refetch() }}>Reintentar</Button>} />

  const riesgos = turnos.data.filter(t => (t.RIESGO ?? 0) > 75 && ['PUBLISHED', 'CLAIMED'].includes(t.ESTADO))
  const ir = (filtro: string) => navegar('/agencia/pendientes', { state: { filtro } })

  return (
    <>
      <PageHeader title="Panel" />
      <Card tint hero>
        <div className="row">
          <span className="ti ok"><Icon name="lock" size="xl" /></span>
          <div className="grow"><div className="sub">Dinero bloqueado</div><div className="big">{dinero(panel.data.BLOQUEADO)}</div></div>
          <Button variante="pri" icon="inbox" onClick={() => ir('all')}>Ver bandeja</Button>
        </div>
      </Card>

      <Section title="Por revisar" icon="inbox">
        <Stats>
          <Tile icon="shield" value={panel.data.AUDITORIAS} label="auditorías" tone="warn" onClick={() => ir('audit')} />
          <Tile icon="scale" value={panel.data.DISPUTAS} label="disputas" tone="warn" onClick={() => ir('disp')} />
          <Tile icon="alert" value={riesgos.length} label="alertas de riesgo" tone="warn" onClick={() => ir('risk')} />
          <Tile icon="cpu" value={panel.data.TRABAJOS_FALLIDOS} label="trabajos fallidos" tone="bad" onClick={() => navegar('/agencia/colas')} />
        </Stats>
      </Section>

      <Section title={`Hoy · ${panel.data.TURNOS_HOY} turnos`} icon="activity" action={<Button variante="ghost" sm onClick={() => navegar('/agencia/en-vivo')}>En vivo <Icon name="chev" size="s" /></Button>}>
        <Card>
          <div className="stackbar">{RESUMEN.map(([estado, , , color]) => <i key={estado} style={{ flex: panel.data.POR_ESTADO[estado] ?? 0, background: color }} />)}</div>
          <div style={{ marginTop: 16 }}>
            <Stats>{RESUMEN.map(([estado, icono, etiqueta]) => <Tile key={estado} icon={icono} value={panel.data.POR_ESTADO[estado] ?? 0} label={etiqueta} />)}</Stats>
          </div>
        </Card>
      </Section>

      <Section title="Riesgo alto" icon="bolt">
        {riesgos.length === 0 ? <Estado tipo="vacio" titulo="Sin turnos en riesgo" /> : (
          <IGrid min={300}>
            {riesgos.map(t => <IconCard key={t.ID_TURNO} icon="alert" tone="bad" title={`${t.TITULO} · ${t.PACIENTE}`} sub={`${fechas.completa(t.FECHA_HORA_INICIO)} · riesgo ${t.RIESGO}`} onClick={() => ir('risk')} />)}
          </IGrid>
        )}
      </Section>
    </>
  )
}
