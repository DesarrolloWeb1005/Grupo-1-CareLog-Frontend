import { useNavigate } from 'react-router'
import { Button, Card, Estado, IGrid, IconCard, Icon, Meta, PageHeader, Section, StateBadge, Stats, Tile, Flag } from '../../components/ui'
import { listarAsignados } from '../../servicios/cuidador'
import { useAsync } from '../../lib/useAsync'
import { dinero } from '../../lib/pagos'
import { TAREAS } from '../../mocks/turnos'
import { useSesion } from '../../context/SesionContext'
import { useToast } from '../../components/ui'

/** Hoy: el turno que viene, mi dinero, próximos y avisos. Datos simulados. */
export function Hoy() {
  const navegar = useNavigate()
  const toast = useToast()
  const { sesion } = useSesion()
  const asignados = useAsync(listarAsignados)
  if (asignados.cargando) return <Estado tipo="cargando" />
  const proximos = (asignados.datos ?? []).filter((a) => !a.soltado)

  return (
    <>
      <PageHeader title={`Hola, ${sesion!.usuario.nombre.split(' ')[0]}`} />

      <Card hi hero>
        <div className="row between">
          <div className="row">
            <span className="ti ok"><Icon name="heart" size="xl" /></span>
            <div>
              <b style={{ fontSize: '1.3rem' }}>Sra. Davis</b>
              <div className="meta"><Meta icon="clock">09:00–13:00</Meta><Meta icon="pin">2 km</Meta></div>
            </div>
          </div>
          <Flag tone="ok" icon="clock">en 12 min</Flag>
        </div>
        <div style={{ margin: '22px 0' }}>
          <Stats>
            {Object.entries(TAREAS).map(([k, [icono, etiqueta]]) => (
              <Tile key={k} icon={icono} value={k === 'pill' ? '12:30' : etiqueta} label={k === 'pill' ? 'medicina' : 'tarea'} tone={k === 'pill' ? 'warn' : 'ok'} />
            ))}
          </Stats>
        </div>
        <div className="row between">
          <div>
            <div className="sub">Recibes</div>
            <b style={{ fontSize: '1.6rem' }}>{dinero(630)}</b>
          </div>
          <div className="row">
            <Button icon="pin" onClick={() => toast('Abriendo mapa', 'pin')}>Ruta</Button>
            <Button variante="pri" icon="check" onClick={() => navegar('/cuidador/en-curso')}>Llegué</Button>
          </div>
        </div>
      </Card>

      <Section title="Mi dinero" icon="wallet">
        <Stats cols3>
          <Tile
            icon="wallet"
            value={dinero(2842.6)}
            label="disponible"
            onClick={() => navegar('/cuidador/ganancias')}
          />
          <Tile
            icon="lock"
            value={dinero(630)}
            label="en 24 h"
            tone="neu"
            onClick={() => navegar('/cuidador/ganancias')}
          />
          <Tile icon="search" value="3" label="turnos cerca" onClick={() => navegar('/cuidador/buscar')} />
        </Stats>
      </Section>

      <Section title="Próximos" icon="cal" action={<Button variante="ghost" sm onClick={() => navegar('/cuidador/agenda')}>Agenda <Icon name="chev" size="s" /></Button>}>
        {proximos.length === 0 ? <Estado tipo="vacio" titulo="Sin turnos próximos" detalle="Busca turnos disponibles cerca de ti." accion={<Button sm icon="search" onClick={() => navegar('/cuidador/buscar')}>Buscar turnos</Button>} /> : (
          <IGrid min={300}>
            {proximos.map((a) => (
              <IconCard key={a.id} icon={a.icono} title={a.paciente} sub={`${a.diaSemana} ${a.dia} · ${a.horario.split('–')[0]}`} onClick={() => navegar('/cuidador/agenda')} right={<StateBadge estado="CLAIMED" />} />
            ))}
          </IGrid>
        )}
      </Section>

      <Section title="Avisos" icon="bell">
        <IGrid min={240}>
          <IconCard
            icon="search"
            title="Turno a 3 km"
            sub={`vie 21:00 · ${dinero(1521)}`}
            onClick={() => navegar('/cuidador/buscar')}
          />
          <IconCard
            icon="dollar"
            title="Pago liberado"
            sub={`SH-1031 · ${dinero(810)}`}
          />
          <IconCard icon="clock" tone="warn" title="Certificación vence" sub="Primeros auxilios · 24 días" onClick={() => navegar('/cuidador/certificaciones')} />
        </IGrid>
      </Section>
    </>
  )
}
