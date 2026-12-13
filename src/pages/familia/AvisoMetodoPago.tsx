import { useNavigate } from 'react-router'
import { Button, Note } from '../../components/ui'
import { listarMetodosPago } from '../../servicios/metodosPago'
import { useFamiliaQuery } from './useFamiliaQuery'

export function AvisoMetodoPago() {
  const navegar = useNavigate()
  const { datos, error, recargar } = useFamiliaQuery('metodos-pago', listarMetodosPago)

  if (error) return (
    <Note tone="warn" icon="wallet">
      No se pudo comprobar el método de pago. <Button sm onClick={recargar}>Reintentar</Button>
    </Note>
  )
  if (!datos || datos.some(metodo => metodo.predeterminada)) return null

  return (
    <Note tone="warn" icon="wallet">
      Agrega un método de pago predeterminado para que un cuidador pueda tomar el turno.
      {' '}<Button sm onClick={() => navegar('/familia/pagos')}>Abrir Pagos</Button>
    </Note>
  )
}
