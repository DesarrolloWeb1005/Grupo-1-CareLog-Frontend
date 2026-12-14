import { Link } from 'react-router'
import { PageHeader, Section, Stats, Tile } from '../../components/ui'
import { useBandejaAgencia } from '../../servicios/pendientesApi'

export function Panel() {
  const { pendientes } = useBandejaAgencia()
  return (
    <>
      <PageHeader title="Panel de agencia" />
      <Section title="Bandeja de esta sesión" icon="inbox">
        <Stats>
          <Tile icon="shield" value={pendientes.filter(p => p.tipo === 'registro').length} label="Registros de cuidado" />
          <Tile icon="scale" value={pendientes.filter(p => p.tipo === 'disputa').length} label="Disputas" />
        </Stats>
        <Link className="btn pri" to="/agencia/pendientes">Abrir pendientes</Link>
      </Section>
      <Section title="Operaciones" icon="settings">
        <div className="row wrap">
          <Link className="btn" to="/agencia/equipo">Verificar certificaciones</Link>
          <Link className="btn" to="/agencia/colas">Consultar trabajos de IA</Link>
        </div>
      </Section>
    </>
  )
}
