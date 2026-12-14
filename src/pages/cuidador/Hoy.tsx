import { useNavigate } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { Button, Card, Estado, IGrid, IconCard, Icon, Meta, PageHeader, Section, StateBadge, Stats, Tile, Flag } from '../../components/ui'
import { listarAsignados } from '../../servicios/cuidador'
import { dinero } from '../../lib/pagos'
import { TAREAS } from '../../mocks/turnos'
import { useSesion } from '../../context/SesionContext'
import { useToast } from '../../components/ui'

/** Hoy: el turno que viene, mi dinero, próximos y avisos. Datos simulados. */
export function Hoy() {
  const navegar = useNavigate()
  const toast = useToast()
  const { sesion } = useSesion()
  const asignados = useQuery({ queryKey: ['agenda-cuidador', sesion?.usuario.id], queryFn: listarAsignados })
  if (asignados.isPending) return <Estado tipo="cargando" />
  if (asignados.error) return <Estado tipo="error" detalle={asignados.error.message} accion={<Button onClick={() => void asignados.refetch()}>Reintentar</Button>} />
  const proximos = (asignados.data ?? []).filter(a => ['CLAIMED', 'IN_PROGRESS'].includes(a.estado))
  const proximo = proximos.find(a => !a.ejemplo)

  return (
    <>
      <PageHeader title={`Hola, ${sesion!.usuario.nombre.split(' ')[0]}`} />

      <Card hi hero>
        <div className="row between">
          <div className="row">
            <span className="ti ok"><Icon name="heart" size="xl" /></span>
            <div>
              <b style={{ fontSize: '1.3rem' }}>{proximo?.paciente ?? 'Sra. Davis'}</b>
              <div className="meta"><Meta icon="clock">{proximo?.horario ?? '09:00–13:00 · Ejemplo'}</Meta></div>
            </div>
          </div>
          {proximo ? <StateBadge estado={proximo.estado} /> : <Flag tone="ok" icon="clock">Ejemplo</Flag>}
        </div>
        {!proximo && <div style={{ margin: '22px 0' }}>
          <Stats>
            {Object.entries(TAREAS).map(([k, [icono, etiqueta]]) => (
              <Tile key={k} icon={icono} value={k === 'pill' ? '12:30' : etiqueta} label={k === 'pill' ? 'medicina' : 'tarea'} tone={k === 'pill' ? 'warn' : 'ok'} />
            ))}
          </Stats>
        </div>}
        <div className="row between">
          {!proximo && <div>
            <div className="sub">Recibes</div>
            <b style={{ fontSize: '1.6rem' }}>{dinero(630)}</b>
          </div>}
          <div className="row">
            {!proximo && <Button icon="pin" onClick={() => toast('Ruta de ejemplo', 'pin')}>Ruta</Button>}
            <Button variante="pri" icon="check" onClick={() => navegar(proximo ? `/cuidador/en-curso?turno=${proximo.id}` : '/cuidador/en-curso')}>Abrir turno</Button>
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
              <IconCard key={a.id} icon={a.icono} title={a.paciente} sub={`${a.diaSemana} ${a.dia} · ${a.horario.split('–')[0]}`} onClick={() => navegar(a.ejemplo ? '/cuidador/agenda' : `/cuidador/en-curso?turno=${a.id}`)} right={<StateBadge estado={a.estado} />} />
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
