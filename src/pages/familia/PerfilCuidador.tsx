import { useNavigate, useParams } from 'react-router'
import { Avatar, Button, Card, Estado, Flag, IGrid, Icon, PageHeader, Section, Stats, Tile } from '../../components/ui'
import { TarjetaTurno } from './componentes'
import { listarTurnos, obtenerCuidador } from '../../servicios/turnos'
import { useFamiliaQuery } from './useFamiliaQuery'

export function PerfilCuidador() {
  const { id = '' } = useParams()
  const navegar = useNavigate()
  const cuidador = useFamiliaQuery('cuidador', () => obtenerCuidador(id), [id])
  const turnos = useFamiliaQuery('turnos', listarTurnos)

  if (cuidador.cargando) return <Estado tipo="cargando" />
  if (cuidador.error || !cuidador.datos)
    return <Estado tipo="error" titulo="No encontramos a este cuidador" detalle={cuidador.error ?? undefined} accion={<Button sm onClick={() => navegar('/familia/cuidadores')}>Volver</Button>} />
  const c = cuidador.datos
  const historial = (turnos.datos ?? []).filter((t) => t.cuidadorId === c.id)

  return (
    <>
      <PageHeader
        title={<><button type="button" className="ib" aria-label="Atrás" onClick={() => navegar('/familia/cuidadores')}><Icon name="back" /></button>{c.nombre}</>}
        actions={<Button variante="pri" icon="plus" onClick={() => navegar('/familia/nuevo-turno')}>Pedir turno</Button>}
      />
      <Card hi hero>
        <div className="row" style={{ gap: 20 }}>
          <Avatar iniciales={c.iniciales} size={88} />
          <div className="grow">
            <b style={{ fontSize: '1.35rem' }}>{c.nombre}</b>
            <div className="sub">{c.rol}</div>
            <div className="chips" style={{ marginTop: 10 }}>
              {c.certificaciones.map((x) => <Flag key={x} tone="ok" icon="shield">{x}</Flag>)}
            </div>
          </div>
        </div>
        <div style={{ marginTop: 22 }}>
          <Stats>
            <Tile icon="cal" value={c.turnos} label="turnos con ustedes" />
            <Tile icon="clock" value={c.puntualidad} label="llegadas a tiempo" />
            <Tile icon="award" value={c.certificaciones.length} label="certificaciones" />
          </Stats>
        </div>
      </Card>
      <Section title="Historial" icon="clock">
        {historial.length === 0 ? <Estado tipo="vacio" titulo="Sin turnos todavía" /> : (
          <IGrid min={270}>{historial.map((t) => <TarjetaTurno key={t.id} turno={t} cuidador={c} />)}</IGrid>
        )}
      </Section>
    </>
  )
}
