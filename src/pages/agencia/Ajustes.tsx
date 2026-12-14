import { useNavigate } from 'react-router'
import { Button, Card, Icon, PageHeader, Section, Stats, Switch, Tile } from '../../components/ui'
import { REGLAS } from '../../mocks/sistema'
import { useSesion } from '../../context/SesionContext'
import { useTema } from '../../context/TemaContext'

/** Ajustes: reglas del negocio (solo lectura) y cuenta. */
export function Ajustes() {
  const navegar = useNavigate()
  const { cerrarSesion } = useSesion()
  const { oscuro, alternar } = useTema()

  return (
    <>
      <PageHeader title="Ajustes" />
      <Section title="Reglas del sistema" icon="settings">
        <Stats>{REGLAS.map(([icono, valor, etiqueta, tono]) => <Tile key={etiqueta} icon={icono} value={valor} label={etiqueta} tone={tono} />)}</Stats>
      </Section>
      <Section title="Cuenta" icon="user">
        <Card>
          <div className="split" style={{ alignItems: 'center' }}>
            <div>
              <div className="li"><span className="ti ok" style={{ width: 30, display: 'grid', placeItems: 'center' }}><Icon name="moon" size="l" /></span><b className="grow">Modo oscuro</b><Switch activo={oscuro} onChange={alternar} etiqueta="Modo oscuro" /></div>
              <p className="sub">Los avisos llegan a la campana de la aplicación.</p>
            </div>
            <Button variante="danger" icon="logout" onClick={() => { cerrarSesion(); navegar('/login') }}>Cerrar sesión</Button>
          </div>
        </Card>
      </Section>
    </>
  )
}
