import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button, Card, Estado, Flag, Icon, IconCard, IGrid, Input, Note, PageHeader, Section, StateBadge, Textarea } from '../../components/ui'
import { fechas, iconoDeTurno } from '../../lib/fechas'
import { calcularPago, dinero } from '../../lib/pagos'
import { EscanerQr } from '../../components/EscanerQr'
import { ModalIncidente } from '../../components/ModalIncidente'
import { marcarTarea } from '../../servicios/operaciones'
import { useSesion } from '../../context/SesionContext'
import { distanciaMetros, type Coordenadas } from '../../lib/geo'
import { ubicacionActual } from '../../lib/ubicacion'
import type { TurnoCuidadorApi } from '../../servicios/turnosCuidador'
import { listarTurnosApi } from '../../servicios/consultas'
import { useConsulta } from '../../lib/useConsulta'
import { cerrarTurno, confirmarLlegada, MAX_NOTA, mensajeVerificacion, RADIO_METROS, VENTANA_MINUTOS } from '../../servicios/turnoEnCurso'
import { exigirSesionVigente } from '../../servicios/api'

type Fase = 'entrada' | 'salida'
const AVANCE = ['CLAIMED', 'IN_PROGRESS', 'COMPLETED', 'SETTLED']

export function TurnoEnCurso() {
  const { sesion } = useSesion()
  const [params, setParams] = useSearchParams()
  const turnos = useConsulta('turnos-cuidador', listarTurnosApi, 8_000)

  if (turnos.isPending) return <Estado tipo="cargando" />
  if (turnos.error) return <Estado tipo="error" detalle={turnos.error.message} />
  const id = params.get('turno')
  const elegido = turnos.data.find(t => t.ID_TURNO === id)

  if (!elegido) {
    // Primero el que ya está en curso y después por hora de inicio.
    const activos = turnos.data
      .filter(t => ['CLAIMED', 'IN_PROGRESS'].includes(t.ESTADO))
      .sort((x, y) => Number(y.ESTADO === 'IN_PROGRESS') - Number(x.ESTADO === 'IN_PROGRESS') || Date.parse(x.FECHA_HORA_INICIO) - Date.parse(y.FECHA_HORA_INICIO))
    const pasados = turnos.data
      .filter(t => ['COMPLETED', 'SETTLED'].includes(t.ESTADO))
      .sort((x, y) => Date.parse(y.FECHA_HORA_INICIO) - Date.parse(x.FECHA_HORA_INICIO))
    const tarjeta = (t: TurnoCuidadorApi, marca: ReactNode) => (
      <IconCard key={t.ID_TURNO} icon={iconoDeTurno(t.TITULO)} title={t.TITULO}
        sub={`${t.PACIENTE} · ${fechas.corta(t.FECHA_HORA_INICIO)} · ${fechas.horario(t.FECHA_HORA_INICIO, t.FECHA_HORA_FIN)}`}
        right={marca} onClick={() => setParams({ turno: t.ID_TURNO })} />
    )
    return (
      <>
        <PageHeader title="Turno en curso" />
        {activos.length === 0 ? <Estado tipo="vacio" titulo="No tienes un turno por registrar" detalle="Toma un turno en Buscar turnos." /> : (
          <IGrid min={300}>
            {activos.map(t => tarjeta(t, t.ESTADO === 'IN_PROGRESS' ? <Flag tone="ok" icon="activity">Trabajando ahora</Flag> : <StateBadge estado={t.ESTADO} />))}
          </IGrid>
        )}
        {pasados.length > 0 && (
          <Section title="Turnos pasados" icon="check">
            <IGrid min={300}>
              {pasados.map(t => tarjeta(t, <Flag tone="neu" icon="lock">Cerrado</Flag>))}
            </IGrid>
          </Section>
        )}
      </>
    )
  }

  const otroEnCurso = turnos.data.find(t => t.ESTADO === 'IN_PROGRESS' && t.ID_TURNO !== elegido.ID_TURNO)

  return (
    <>
      <PageHeader title={<><button type="button" className="ib" aria-label="Volver a la lista" onClick={() => setParams({})}><Icon name="back" /></button>Turno en curso</>} />
      <VerificarTurno key={elegido.ID_TURNO} id={elegido.ID_TURNO} guardado={elegido} usuario={sesion!.usuario.id} otroEnCurso={otroEnCurso?.TITULO} />
      <Tareas turno={elegido} onCambio={() => void turnos.refetch()} />
    </>
  )
}

function VerificarTurno({ id, guardado, usuario, otroEnCurso }: { id: string; guardado: TurnoCuidadorApi; usuario: string; otroEnCurso?: string }) {
  const navegar = useNavigate()
  const cliente = useQueryClient()
  const { sesion } = useSesion()
  const [local, setConfirmado] = useState(guardado)
  // Gana el estado más avanzado: el de esta pantalla o el que trae el refresco.
  const confirmado = AVANCE.indexOf(guardado.ESTADO) > AVANCE.indexOf(local.ESTADO) ? guardado : local
  const fase: Fase = confirmado.ESTADO === 'IN_PROGRESS' ? 'salida' : 'entrada'
  const [qr, setQr] = useState('')
  const [nota, setNota] = useState('')
  const [escaner, setEscaner] = useState(false)
  const [gps, setGps] = useState<Coordenadas | null>(null)
  const [ahora, setAhora] = useState(Date.now)
  const [incidente, setIncidente] = useState(false)
  const domicilio: Coordenadas = { lat: Number(confirmado.LATITUD), lng: Number(confirmado.LONGITUD) }
  const fecha = confirmado.FECHA_HORA_INICIO
  const esperaGps = useMutation({
    mutationFn: ubicacionActual,
    onSuccess: setGps,
    onError: () => setGps(null),
  })
  const verificar = useMutation({
    mutationFn: async () => {
      const posicion = await ubicacionActual()
      exigirSesionVigente(sesion)
      setGps(posicion)
      const distancia = distanciaMetros(posicion, domicilio)
      const datos = { id, ubicacion: posicion, distancia, qrToken: qr }
      if (fase === 'entrada') {
        const minutos = (Date.now() - Date.parse(fecha)) / 60_000
        return { turno: await confirmarLlegada({ ...datos, minutos }) }
      }
      return cerrarTurno({ ...datos, nota })
    },
    onSuccess: respuesta => {
      setConfirmado(respuesta.turno)
      setQr('')
      void cliente.invalidateQueries({ queryKey: ['turnos-cuidador', usuario] })
    },
  })

  useEffect(() => {
    const reloj = window.setInterval(() => setAhora(Date.now()), 1000)
    return () => window.clearInterval(reloj)
  }, [])

  const distancia = gps ? distanciaMetros(gps, domicilio) : null
  const minutos = (ahora - Date.parse(fecha)) / 60_000
  const margen = VENTANA_MINUTOS * 60_000
  const desde = fechas.hora(new Date(Date.parse(fecha) - margen).toISOString())
  const hasta = fechas.hora(new Date(Date.parse(fecha) + margen).toISOString())
  const impedimento = fase === 'entrada' && otroEnCurso ? `Ya estás trabajando en «${otroEnCurso}». Ciérralo antes de iniciar este.`
    : fase === 'entrada' && minutos < -VENTANA_MINUTOS ? `Todavía no: puedes registrar tu llegada a partir de las ${desde} (faltan ${Math.ceil(-minutos - VENTANA_MINUTOS)} min).`
    : fase === 'entrada' && minutos > VENTANA_MINUTOS ? `Se pasó la hora de llegada: era hasta las ${hasta}.`
    : distancia === null ? 'Activa el GPS para comprobar tu ubicación.'
    : distancia > RADIO_METROS ? `Estás a ${Math.round(distancia)} m. El límite es 100 m.`
    : !qr.trim() ? `Escanea o pega el QR de ${fase}.`
    : fase === 'salida' && !nota.trim() ? 'Escribe la nota de cuidado.' : ''
  const terminado = !['CLAIMED', 'IN_PROGRESS'].includes(confirmado.ESTADO)

  return (
    <>
      <Card hi style={{ marginTop: 16 }}>
        <div className="row between" style={{ flexWrap: 'wrap' }}>
          <b>{confirmado.TITULO} · {confirmado.PACIENTE}</b>
          <div className="row">
            <StateBadge estado={confirmado.ESTADO} />
            {confirmado.ESTADO === 'IN_PROGRESS' && <Button variante="dsolid" icon="alert" className="btn-incidente" onClick={() => setIncidente(true)}>Reportar incidente</Button>}
          </div>
        </div>
        <p className="sub">{confirmado.DIRECCION}</p>
        <p><b>{fechas.corta(confirmado.FECHA_HORA_INICIO)} · {fechas.horario(confirmado.FECHA_HORA_INICIO, confirmado.FECHA_HORA_FIN)}</b></p>
        {confirmado.ESTADO === 'CLAIMED' && <p className="sub">Puedes registrar tu llegada de {desde} a {hasta}.</p>}
        {confirmado.ESTADO === 'IN_PROGRESS' && <Note tone="ok" icon="activity">Estás trabajando en este turno.</Note>}
        {['COMPLETED', 'SETTLED'].includes(confirmado.ESTADO) && (
          <>
            <Note tone="ok" icon="check">{confirmado.ESTADO === 'SETTLED' ? 'Turno cerrado. Tu ganancia ya se liberó.' : 'Turno cerrado. Se espera la ganancia.'}</Note>
            <IconCard icon="wallet" title={dinero(calcularPago({ tarifa: Number(confirmado.TARIFA_BASE_HORA), horas: Number(confirmado.HORAS_ESTIMADAS), bono: Number(confirmado.BONO_URGENCIA) }).neto)}
              sub="Toca para ver tus ganancias" onClick={() => navegar('/cuidador/ganancias')} />
          </>
        )}
        {!terminado && <>
          <div className="row" style={{ margin: '12px 0' }}>
            <Button icon="pin" cargando={esperaGps.isPending} disabled={esperaGps.isPending || verificar.isPending} onClick={() => esperaGps.mutate()}>Obtener ubicación GPS</Button>
            <a className="btn" href={`https://www.google.com/maps/dir/?api=1&destination=${domicilio.lat},${domicilio.lng}`}
              target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none' }}>
              <Icon name="pin" size="s" />Abrir en Google Maps
            </a>
            {distancia !== null && <span>{Math.round(distancia)} m del domicilio</span>}
          </div>
          {esperaGps.error && <p role="alert">{esperaGps.error.message}</p>}
          <div className="row">
            <Button icon="qr" disabled={verificar.isPending} onClick={() => setEscaner(true)}>Escanear QR de {fase}</Button>
            <Input etiqueta={`Token QR de ${fase}`} placeholder="Pega el token del QR" value={qr} maxLength={512}
              disabled={verificar.isPending} onChange={e => { setQr(e.target.value); verificar.reset() }} />
          </div>
          {fase === 'salida' && <label>Nota de cuidado
            <Textarea etiqueta="Nota de cuidado" rows={4} value={nota} maxLength={MAX_NOTA} disabled={verificar.isPending} onChange={e => setNota(e.target.value)} />
          </label>}
          {impedimento && <div role="status"><Note tone="warn" icon="alert">{impedimento}</Note></div>}
          {verificar.error && <p role="alert">{mensajeVerificacion(verificar.error)}</p>}
          <Button variante="pri" cargando={verificar.isPending} disabled={Boolean(impedimento) || verificar.isPending}
            onClick={() => verificar.mutate()}>{fase === 'entrada' ? 'Confirmar llegada' : 'Cerrar turno'}</Button>
        </>}
      </Card>
      {incidente && <ModalIncidente turnoId={id} turno={`${confirmado.TITULO} · ${confirmado.PACIENTE}`} onCerrar={() => setIncidente(false)} />}
      <EscanerQr abierto={escaner} titulo={`Escanear QR de ${fase}`} onCerrar={() => setEscaner(false)} onEscaneado={token => {
        setQr(token)
        verificar.reset()
        setEscaner(false)
      }} />
    </>
  )
}

/** Ícono según lo que dice la tarea; las tareas son texto libre del cliente. */
function iconoDeTarea(descripcion: string) {
  const texto = descripcion.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  if (/\b(bano|banar|aseo|higiene|ducha)/.test(texto)) return 'bath'
  if (/comida|aliment|desayuno|almuerzo|\bcena\b|comer/.test(texto)) return 'food'
  if (/medic|pastilla|dosis|inyec/.test(texto)) return 'pill'
  if (/camin|paseo|movilid|ejercicio/.test(texto)) return 'walk'
  return 'list'
}

/** Lista de tareas: se ve siempre y se marca mientras el turno está en curso. */
function Tareas({ turno, onCambio }: { turno: TurnoCuidadorApi; onCambio: () => void }) {
  const enCurso = turno.ESTADO === 'IN_PROGRESS'
  const marcar = useMutation({
    mutationFn: (t: { id: string; hecha: boolean }) => marcarTarea(turno.ID_TURNO, t.id, t.hecha),
    onSuccess: onCambio,
  })
  const [ahora, setAhora] = useState(Date.now)
  useEffect(() => {
    const reloj = window.setInterval(() => setAhora(Date.now()), 30_000)
    return () => window.clearInterval(reloj)
  }, [])
  if (!turno.TAREAS.length) return null

  const hechas = turno.TAREAS.filter(t => t.COMPLETADA).length
  const faltan = turno.TAREAS.filter(t => t.OBLIGATORIA && !t.COMPLETADA).length
  const duracion = Date.parse(turno.FECHA_HORA_FIN) - Date.parse(turno.FECHA_HORA_INICIO)
  // En curso: lo que falta para la hora de fin, sin pasar de la duración del turno.
  const restante = enCurso ? Math.min(duracion, Math.max(0, Date.parse(turno.FECHA_HORA_FIN) - ahora)) : duracion
  const porcentaje = duracion > 0 ? (restante / duracion) * 100 : 0
  const minutos = Math.ceil(restante / 60_000)
  const reloj = `${Math.floor(minutos / 60)}:${String(minutos % 60).padStart(2, '0')}`

  return (
    <Card className="step" style={{ marginTop: 16 }}>
      <div className={`stepn ${faltan ? '' : 'ok'}`}><Icon name={faltan ? 'list' : 'check'} size="s" /></div>
      <div className="grow">
        <div className="ct">Tareas<span className="r sub">{hechas}/{turno.TAREAS.length}</span></div>
        <div className="split" style={{ alignItems: 'center' }}>
          <div className="ring" style={{ background: `conic-gradient(var(--acc) 0 ${porcentaje}%, var(--sunken) ${porcentaje}% 100%)` }}>
            <div><b>{reloj}</b><div className="sub">{enCurso ? 'restante' : 'duración'}</div></div>
          </div>
          <div>
            {turno.TAREAS.map(t => {
              const activa = enCurso && !marcar.isPending
              const alternar = () => { if (activa) marcar.mutate({ id: t.ID_TAREA, hecha: !t.COMPLETADA }) }
              return (
                <div key={t.ID_TAREA} className={`li ${activa ? 'click' : ''}`} role="checkbox" aria-checked={t.COMPLETADA} aria-disabled={!activa} tabIndex={0}
                  onClick={alternar}
                  onKeyDown={e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); alternar() } }}>
                  <span className={`ti ${t.COMPLETADA ? 'ok' : t.OBLIGATORIA ? 'warn' : 'neu'}`} style={{ width: 30, display: 'grid', placeItems: 'center' }}>
                    <Icon name={t.COMPLETADA ? 'check' : iconoDeTarea(t.DESCRIPCION)} size="l" />
                  </span>
                  <b className="grow" style={t.COMPLETADA ? { textDecoration: 'line-through', color: 'var(--mute)' } : undefined}>{t.DESCRIPCION}</b>
                  {t.OBLIGATORIA && !t.COMPLETADA && <Flag tone="warn">Obligatoria</Flag>}
                </div>
              )
            })}
            <p className="sub">{turno.ESTADO !== 'CLAIMED' && !enCurso ? 'El turno está cerrado.' : !enCurso ? 'Podrás marcarlas después de registrar tu llegada.' : faltan ? `Faltan ${faltan} obligatorias. Si cierras sin marcarlas, el pago queda retenido hasta que la agencia lo revise.` : 'Obligatorias completas.'}</p>
            {marcar.error && <p role="alert">{marcar.error.message}</p>}
          </div>
        </div>
      </div>
    </Card>
  )
}
