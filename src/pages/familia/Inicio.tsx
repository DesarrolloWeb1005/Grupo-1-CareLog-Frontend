import { useNavigate } from 'react-router'
import { Avatar, Button, Card, Estado, IGrid, IconCard, Meta, PageHeader, Section, StateBadge, Stats, Steps, Tile, Icon } from '../../components/ui'
import { Categorias, TarjetaCuidador, TarjetaTurno } from './componentes'
import { esEjemplo, listarCuidadores, listarTurnos } from '../../servicios/turnos'
import { useFamiliaQuery } from './useFamiliaQuery'
import { calcularPago, dinero } from '../../lib/pagos'
import { HORAS_ESTADO } from '../../mocks/turnos'
import { useSesion } from '../../context/SesionContext'

export function Inicio() {
  const navegar = useNavigate()
  const { sesion } = useSesion()
  const turnos = useFamiliaQuery('turnos', listarTurnos)
  const cuidadores = useFamiliaQuery('cuidadores', listarCuidadores)

  if (turnos.cargando || cuidadores.cargando) return <Estado tipo="cargando" />
  if (turnos.error || cuidadores.error || !turnos.datos || !cuidadores.datos)
    return <Estado tipo="error" detalle={turnos.error ?? cuidadores.error ?? undefined} accion={<Button sm icon="refresh" onClick={turnos.recargar}>Reintentar</Button>} />

  const activo = turnos.datos.find((t) => t.estado === 'IN_PROGRESS')
  const cuidadorDe = (id: string | null) => cuidadores.datos!.find((c) => c.id === id)
  const pendientes = turnos.datos.filter((t) => t.estado === 'DRAFT' || t.estado === 'PUBLISHED' || t.auditoria)
  const proximos = turnos.datos.filter((t) => ['CLAIMED', 'PUBLISHED', 'DRAFT'].includes(t.estado))
  const cuidadorActivo = cuidadorDe(activo?.cuidadorId ?? null)

  return (
    <>
      <PageHeader
        title={`Hola, ${sesion!.usuario.nombre.split(' ')[0]}`}
        actions={<Button variante="pri" icon="plus" onClick={() => navegar('/familia/nuevo-turno')}>Nuevo turno</Button>}
      />

      {activo ? (
        <Card hi hero onClick={() => navegar(`/familia/turnos/${activo.id}`)}>
          <div className="row between">
            <div className="row">
              <Avatar iniciales={cuidadorActivo?.iniciales ?? '?'} size={56} />
              <div>
                <b style={{ fontSize: '1.3rem' }}>{cuidadorActivo?.nombre.split(' ')[0] ?? 'Cuidador asignado'} con {activo.para.toLowerCase()}</b>
                <div className="meta">
                  <Meta icon="clock">{activo.inicio}–{activo.fin}</Meta>
                  <Meta icon="pin">{activo.direccion ?? 'Ubicación de ejemplo'}</Meta>
                </div>
              </div>
            </div>
            <StateBadge estado={activo.estado} />
          </div>
          <div style={{ margin: '28px 0 24px' }}><Steps estado={activo.estado} horas={esEjemplo(activo.id) ? HORAS_ESTADO : undefined} /></div>
          {esEjemplo(activo.id) && <Stats>
            <Tile icon="pin" value="38 m" label="llegó 09:04" />
            <Tile icon="qr" value="QR" label="verificado" />
            <Tile icon="pill" value="12:30" label="medicina" tone="warn" />
            <Tile icon="lock" value={dinero(calcularPago(activo).bruto)} label="retenido"/>
          </Stats>}
        </Card>
      ) : (
        <Estado tipo="vacio" titulo="No hay un turno en curso" detalle="Cuando un cuidador llegue, lo verás aquí en vivo." />
      )}

      {pendientes.length > 0 && (
        <Section title="Pendiente" icon="alert">
          <IGrid min={240}>
            {pendientes.map((t) => (
              <IconCard
                key={t.id}
                icon={t.auditoria ? 'lock' : t.estado === 'DRAFT' ? 'pen' : 'clock'}
                tone="warn"
                title={t.auditoria ? 'Pago en revisión' : t.estado === 'DRAFT' ? 'Borrador sin publicar' : `${t.tipo} sin cuidador`}
                sub={t.auditoria ? `${t.id} · medicina` : `${t.diaSemana} ${t.dia}`}
                onClick={() => navegar(`/familia/turnos/${t.id}`)}
              />
            ))}
          </IGrid>
        </Section>
      )}

      <Section title="Nuevo turno" icon="plus">
        <Categorias onElegir={(tipo) => navegar('/familia/nuevo-turno', { state: { tipo } })} />
      </Section>

      <Section
        title="Próximos"
        icon="cal"
        action={<Button variante="ghost" sm onClick={() => navegar('/familia/turnos')}>Ver todos <Icon name="chev" size="s" /></Button>}
      >
        <IGrid min={270}>
          {proximos.map((t) => <TarjetaTurno key={t.id} turno={t} cuidador={cuidadorDe(t.cuidadorId)} />)}
        </IGrid>
      </Section>

      <Section title="Sus cuidadores" icon="users">
        <IGrid min={220}>{cuidadores.datos.map((c) => <TarjetaCuidador key={c.id} cuidador={c} />)}</IGrid>
      </Section>
    </>
  )
}
