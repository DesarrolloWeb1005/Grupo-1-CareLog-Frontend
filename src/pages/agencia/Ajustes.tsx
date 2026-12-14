import { useNavigate } from 'react-router'
import { Button, Card, PageHeader, Switch } from '../../components/ui'
import { useSesion } from '../../context/SesionContext'
import { useTema } from '../../context/TemaContext'

export function Ajustes() {
  const navegar = useNavigate()
  const { cerrarSesion } = useSesion()
  const { oscuro, alternar } = useTema()
  return (
    <>
      <PageHeader title="Ajustes" />
      <Card>
        <div className="row wrap">
          <span className="grow">Modo oscuro</span>
          <Switch activo={oscuro} onChange={alternar} etiqueta="Modo oscuro" />
          <Button variante="danger" icon="logout" onClick={() => { cerrarSesion(); navegar('/login') }}>Cerrar sesión</Button>
        </div>
      </Card>
    </>
  )
}
