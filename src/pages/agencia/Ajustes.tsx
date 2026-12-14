import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button, Card, Icon, PageHeader, Section, Stats, Switch, Tile } from '../../components/ui'
import { obtenerReglas } from '../../servicios/sistema'
import { useSesion } from '../../context/SesionContext'
import { useTema } from '../../context/TemaContext'

/** Ajustes: reglas del negocio (solo lectura) y cuenta. */
export function Ajustes() {
  const navegar = useNavigate()
  const { cerrarSesion } = useSesion()
  const { oscuro, alternar } = useTema()
  const [correo, setCorreo] = useState(true)

  return (
    <>
      <PageHeader title="Ajustes" />
      <Section title="Reglas de ejemplo" icon="settings">
        <Stats>{obtenerReglas().map(([icono, valor, etiqueta, tono]) => <Tile key={etiqueta} icon={icono} value={valor} label={etiqueta} tone={tono} />)}</Stats>
      </Section>
      <Section title="Cuenta" icon="user">
        <Card>
          <div className="split" style={{ alignItems: 'center' }}>
            <div>
              <div className="li"><span className="ti ok" style={{ width: 30, display: 'grid', placeItems: 'center' }}><Icon name="moon" size="l" /></span><b className="grow">Modo oscuro</b><Switch activo={oscuro} onChange={alternar} etiqueta="Modo oscuro" /></div>
              <div className="li"><span className="ti ok" style={{ width: 30, display: 'grid', placeItems: 'center' }}><Icon name="bell" size="l" /></span><b className="grow">Avisos por correo (simulado)</b><Switch activo={correo} onChange={setCorreo} etiqueta="Avisos por correo (simulado)" /></div>
            </div>
            <Button variante="danger" icon="logout" onClick={() => { cerrarSesion(); navegar('/login') }}>Cerrar sesión</Button>
          </div>
        </Card>
      </Section>
    </>
  )
}
