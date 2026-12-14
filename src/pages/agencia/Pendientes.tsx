import { PageHeader } from '../../components/ui'
import { PendientesApi } from './PendientesApi'

export function Pendientes() {
  return (
    <>
      <PageHeader title="Pendientes" />
      <PendientesApi />
    </>
  )
}
