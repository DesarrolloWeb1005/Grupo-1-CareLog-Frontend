import { PageHeader } from '../../components/ui'
import { api } from '../../servicios/api'
import { AccionPorId } from './AccionPorId'

export function Equipo() {
  return (
    <>
      <PageHeader title="Verificación de certificaciones" />
      <AccionPorId titulo="Verificar certificación" campo="ID de la solicitud" icono="award"
        ayuda="Usa el ID de solicitud que recibe el cuidador al registrar su certificación."
        ejecutar={async id => {
          const resultado = await api<{ ID_CUIDADOR_CERT: string; VERIFICADA: boolean }>(
            `/certifications/${id}/verification`, { method: 'PUT' })
          return `${resultado.ID_CUIDADOR_CERT} · ${resultado.VERIFICADA ? 'Verificada' : 'Pendiente'}`
        }}
      />
    </>
  )
}
