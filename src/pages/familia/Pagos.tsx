import { useState } from 'react'
import { Button, Card, Estado, Flag, IGrid, Note, PageHeader, useToast } from '../../components/ui'
import { ModalTarjeta } from '../../components/ModalTarjeta'
import { listarMetodosPago } from '../../servicios/metodosPago'
import { useFamiliaQuery } from './useFamiliaQuery'

export function Pagos() {
  const toast = useToast()
  const { datos, cargando, error, recargar } = useFamiliaQuery('metodos-pago', listarMetodosPago)
  const [agregando, setAgregando] = useState(false)

  return (
    <>
      <PageHeader title="Métodos de pago"
        actions={<Button icon="plus" onClick={() => setAgregando(true)}>Agregar método</Button>} />
      {cargando && <Estado tipo="cargando" />}
      {error && <Estado tipo="error" detalle={error} accion={<Button onClick={recargar}>Reintentar</Button>} />}
      {datos?.length === 0 && <Estado tipo="vacio" titulo="Aún no tienes métodos de pago" />}
      {!!datos?.length && (
        <>
          {!datos.some(metodo => metodo.predeterminada) && <Note tone="warn">Agrega un método predeterminado para que puedan tomar tus turnos.</Note>}
          <IGrid min={240}>
            {datos.map(metodo => (
              <Card key={metodo.id}>
                <b>{metodo.tipo}</b>
                {metodo.ultimos4 && <p>Terminada en {metodo.ultimos4}</p>}
                {metodo.predeterminada && <Flag tone="ok">Predeterminado</Flag>}
              </Card>
            ))}
          </IGrid>
        </>
      )}
      <ModalTarjeta abierto={agregando} onCerrar={() => setAgregando(false)} onGuardado={() => {
        setAgregando(false)
        recargar()
        toast('Método de pago guardado')
      }} />
    </>
  )
}
