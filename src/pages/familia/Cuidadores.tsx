import { Button, Estado, IGrid, PageHeader } from '../../components/ui'
import { TarjetaCuidador } from './componentes'
import { listarCuidadores } from '../../servicios/turnos'
import { useFamiliaQuery } from './useFamiliaQuery'

export function Cuidadores() {
  const { datos, cargando, error, recargar } = useFamiliaQuery('cuidadores', listarCuidadores)
  return (
    <>
      <PageHeader title="Cuidadores" />
      {cargando ? <Estado tipo="cargando" /> : error || !datos ? (
        <Estado tipo="error" detalle={error ?? undefined} accion={<Button sm icon="refresh" onClick={recargar}>Reintentar</Button>} />
      ) : datos.length === 0 ? (
        <Estado tipo="vacio" titulo="Aún no tienes cuidadores" detalle="Aparecerán cuando alguien reclame uno de tus turnos." />
      ) : (
        <IGrid min={240}>{datos.map((c) => <TarjetaCuidador key={c.id} cuidador={c} conCertificaciones />)}</IGrid>
      )}
    </>
  )
}
