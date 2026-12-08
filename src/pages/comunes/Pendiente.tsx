import { Estado, PageHeader } from '../../components/ui'

/** Marcador para pantallas que se construyen en tareas posteriores de Jeff (J2–J6). */
export function Pendiente({ titulo, tarea }: { titulo: string; tarea: string }) {
  return (
    <>
      <PageHeader title={titulo} />
      <Estado tipo="vacio" titulo="Pantalla en construcción" detalle={`Se construye en la tarea ${tarea}.`} />
    </>
  )
}
