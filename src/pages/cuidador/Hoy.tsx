import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { Button, Card, Estado, IGrid, IconCard, Meta, PageHeader, Section, StateBadge, Stats, Textarea, Tile, Icon } from '../../components/ui'
import { listarDisponibles, listarTurnosApi, obtenerGananciasApi } from '../../servicios/consultas'
import { useConsulta } from '../../lib/useConsulta'
import { calcularPago, dinero } from '../../lib/pagos'
import { fechas, iconoDeTurno } from '../../lib/fechas'
import { useSesion } from '../../context/SesionContext'
import { listarAclaraciones, responderAclaracion, type AclaracionApi } from '../../servicios/operaciones'

/** Hoy: el turno que viene, mi dinero y próximos. */
export function Hoy() {
  const navegar = useNavigate()
  const { sesion } = useSesion()
  const turnos = useConsulta('turnos-cuidador', listarTurnosApi, 8_000)
  const ganancias = useConsulta('ganancias', obtenerGananciasApi)
  const disponibles = useConsulta('disponibles-hoy', signal => listarDisponibles(undefined, signal))

  if (turnos.isPending) return <Estado tipo="cargando" />
  if (turnos.error) return <Estado tipo="error" detalle={turnos.error.message} accion={<Button onClick={() => void turnos.refetch()}>Reintentar</Button>} />
  const proximos = turnos.data
    .filter(t => ['CLAIMED', 'IN_PROGRESS'].includes(t.ESTADO))
    .sort((a, b) => a.FECHA_HORA_INICIO.localeCompare(b.FECHA_HORA_INICIO))
  const proximo = proximos.find(t => t.ESTADO === 'IN_PROGRESS') ?? proximos[0]

  return (
    <>
      <PageHeader title={`Hola, ${sesion!.usuario.nombre.split(' ')[0]}`} />
      <Aclaraciones />

      {proximo ? (
        <Card hi hero>
          <div className="row between">
            <div className="row">
              <span className="ti ok"><Icon name={iconoDeTurno(proximo.TITULO)} size="xl" /></span>
              <div>
                <b style={{ fontSize: '1.3rem' }}>{proximo.TITULO}</b>
                <div className="sub">{proximo.PACIENTE}</div>
                <div className="meta">
                  <Meta icon="clock">{fechas.corta(proximo.FECHA_HORA_INICIO)} · {fechas.horario(proximo.FECHA_HORA_INICIO, proximo.FECHA_HORA_FIN)}</Meta>
                  <Meta icon="pin">{proximo.DIRECCION}</Meta>
                </div>
              </div>
            </div>
            <StateBadge estado={proximo.ESTADO} />
          </div>
          <div className="row between">
            <div>
              <div className="sub">Recibes</div>
              <b style={{ fontSize: '1.6rem' }}>{dinero(calcularPago({ tarifa: proximo.TARIFA_BASE_HORA, horas: proximo.HORAS_ESTIMADAS, bono: proximo.BONO_URGENCIA }).neto)}</b>
            </div>
            <Button variante="pri" icon="check" onClick={() => navegar(`/cuidador/en-curso?turno=${proximo.ID_TURNO}`)}>Abrir turno</Button>
          </div>
        </Card>
      ) : (
        <Estado tipo="vacio" titulo="Sin turnos próximos" detalle="Busca turnos disponibles cerca de ti." accion={<Button sm icon="search" onClick={() => navegar('/cuidador/buscar')}>Buscar turnos</Button>} />
      )}

      <Section title="Mi dinero" icon="wallet">
        <Stats cols3>
          <Tile icon="wallet" value={ganancias.data ? dinero(ganancias.data.SALDO) : '—'} label="saldo" onClick={() => navegar('/cuidador/ganancias')} />
          <Tile icon="lock" value={ganancias.data ? dinero(ganancias.data.EN_24H) : '—'} label="en 24 h" tone="neu" onClick={() => navegar('/cuidador/ganancias')} />
          <Tile icon="search" value={disponibles.data?.TURNOS.length ?? '—'} label="turnos disponibles" onClick={() => navegar('/cuidador/buscar')} />
        </Stats>
      </Section>

      {proximos.length > 0 && (
        <Section title="Próximos" icon="cal" action={<Button variante="ghost" sm onClick={() => navegar('/cuidador/agenda')}>Agenda <Icon name="chev" size="s" /></Button>}>
          <IGrid min={300}>
            {proximos.map(t => (
              <IconCard key={t.ID_TURNO} icon={iconoDeTurno(t.TITULO)} title={t.TITULO} sub={`${t.PACIENTE} · ${fechas.corta(t.FECHA_HORA_INICIO)} · ${fechas.hora(t.FECHA_HORA_INICIO)}`} onClick={() => navegar(`/cuidador/en-curso?turno=${t.ID_TURNO}`)} right={<StateBadge estado={t.ESTADO} />} />
            ))}
          </IGrid>
        </Section>
      )}
    </>
  )
}

/** Preguntas de la agencia que siguen sin respuesta. */
function Aclaraciones() {
  const consulta = useConsulta('aclaraciones', listarAclaraciones, 30_000)
  const pendientes = consulta.data?.filter(a => a.RESPUESTA === null) ?? []
  if (!pendientes.length) return null
  return (
    <Section title="La agencia necesita una aclaración" icon="alert">
      {pendientes.map(a => <Responder key={a.ID_ACLARACION} aclaracion={a} onEnviada={() => void consulta.refetch()} />)}
    </Section>
  )
}

function Responder({ aclaracion: a, onEnviada }: { aclaracion: AclaracionApi; onEnviada: () => void }) {
  const [texto, setTexto] = useState('')
  const envio = useMutation({ mutationFn: () => responderAclaracion(a.ID_ACLARACION, texto.trim()), onSuccess: onEnviada })
  return (
    <Card>
      <b>{a.TITULO}</b>
      <p>{a.PREGUNTA}</p>
      <Textarea etiqueta="Tu respuesta" rows={3} maxLength={500} value={texto} onChange={e => setTexto(e.target.value)} placeholder="Escribe tu respuesta" />
      {envio.error && <p role="alert">{envio.error.message}</p>}
      <Button variante="pri" icon="send" cargando={envio.isPending} disabled={!texto.trim() || envio.isPending} onClick={() => envio.mutate()}>Enviar respuesta</Button>
    </Card>
  )
}
