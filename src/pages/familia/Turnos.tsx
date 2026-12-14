import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { Button, Chip, Estado, IGrid, PageHeader, Tabs } from '../../components/ui'
import { TarjetaTurno } from './componentes'
import { listarCuidadores, listarTurnos } from '../../servicios/turnos'
import { useFamiliaQuery } from './useFamiliaQuery'
import { CATEGORIAS, type Pestana } from '../../mocks/turnos'

export function Turnos() {
  const navegar = useNavigate()
  const [pestana, setPestana] = useState<Pestana>('next')
  const [tipos, setTipos] = useState<string[]>([])
  const turnos = useFamiliaQuery('turnos', listarTurnos)
  const cuidadores = useFamiliaQuery('cuidadores', listarCuidadores)

  const visibles = useMemo(
    () => (turnos.datos ?? []).filter((t) => t.pestana === pestana && (tipos.length === 0 || tipos.includes(t.tipo))),
    [turnos.datos, pestana, tipos],
  )
  const alternarTipo = (t: string) => setTipos((l) => (l.includes(t) ? l.filter((x) => x !== t) : [...l, t]))

  return (
    <>
      <PageHeader title="Turnos" actions={<Button variante="pri" icon="plus" onClick={() => navegar('/familia/nuevo-turno')}>Nuevo turno</Button>} />
      <div className="row between" style={{ marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
        <Tabs
          valor={pestana}
          onChange={setPestana}
          opciones={[
            { valor: 'next', etiqueta: 'Próximos', icon: 'cal' },
            { valor: 'act', etiqueta: 'Activos', icon: 'activity' },
            { valor: 'past', etiqueta: 'Historial', icon: 'clock' },
          ]}
        />
        <div className="chips">
          {CATEGORIAS.slice(0, 3).map(([etiqueta, icono]) => (
            <Chip key={etiqueta} activo={tipos.includes(etiqueta)} icon={icono} onClick={() => alternarTipo(etiqueta)}>{etiqueta}</Chip>
          ))}
        </div>
      </div>

      {turnos.cargando ? <Estado tipo="cargando" /> : turnos.error ? (
        <Estado tipo="error" detalle={turnos.error} accion={<Button sm icon="refresh" onClick={turnos.recargar}>Reintentar</Button>} />
      ) : visibles.length === 0 ? (
        <Estado tipo="vacio" titulo="No hay turnos aquí" detalle="Cambia de pestaña o quita los filtros." />
      ) : (
        <IGrid min={270}>
          {visibles.map((t) => <TarjetaTurno key={t.id} turno={t} cuidador={cuidadores.datos?.find((c) => c.id === t.cuidadorId)} />)}
        </IGrid>
      )}
    </>
  )
}
