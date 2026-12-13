import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router'
import {
  Avatar, Button, Card, Chip, Estado, Flag, IGrid, IconCard, Icon, Meta, Modal, Note, PageHeader, Section,
  StateBadge, Stats, Steps, Textarea, Tile, useToast,
} from '../../components/ui'
import { abrirDisputa, cancelarTurno, esEjemplo, explicarConflictoTurno, obtenerCuidador, obtenerTurno, publicarTurno } from '../../servicios/turnos'
import { useFamiliaQuery } from './useFamiliaQuery'
import { esCancelado, FLUJO } from '../../lib/estados'
import { calcularPago, calcularPenalizacion, condicionCancelacion, dinero } from '../../lib/pagos'
import { HORAS_ESTADO, TAREAS } from '../../mocks/turnos'
import { AvisoMetodoPago } from './AvisoMetodoPago'

const MOTIVOS_DISPUTA = ['El cuidador no llegó a tiempo', 'Tareas incompletas', 'Cobro incorrecto', 'Otro']

/** Detalle de turno (familia). Acciones según estado: publicar, cancelar, generar QR y disputar. */
export function DetalleTurno() {
  const { id = '' } = useParams()
  const navegar = useNavigate()
  const toast = useToast()
  const cliente = useQueryClient()
  const turno = useFamiliaQuery('turno', () => obtenerTurno(id), [id])
  const idCuidador = turno.datos?.cuidadorId
  const cuidador = useFamiliaQuery('cuidador', async () => idCuidador ? obtenerCuidador(idCuidador) : null, [idCuidador])

  const [modal, setModal] = useState<'cancelar' | 'disputa' | null>(null)
  const [motivo, setMotivo] = useState('')
  const [momentoCancelacion, setMomentoCancelacion] = useState(Date.now)
  const [motivoDisputa, setMotivoDisputa] = useState(MOTIVOS_DISPUTA[0])
  const [detalle, setDetalle] = useState('')
  const [disputa, setDisputa] = useState<{ turno: string; id: string } | null>(null)
  const accion = useMutation({ mutationFn: (ejecutar: () => Promise<unknown>) => ejecutar() })
  const ocupado = accion.isPending

  if (turno.cargando) return <Estado tipo="cargando" />
  if (turno.error || !turno.datos)
    return <Estado tipo="error" titulo="No encontramos este turno" detalle={turno.error ?? undefined} accion={<Button sm onClick={() => navegar('/familia/turnos')}>Volver a turnos</Button>} />

  const t = turno.datos
  const c = cuidador.datos
  const pago = calcularPago(t)
  const penalizacion = calcularPenalizacion(pago.bruto)
  const ejemplo = esEjemplo(t.id)
  const idx = FLUJO.indexOf(t.estado as (typeof FLUJO)[number])
  const cancelado = esCancelado(t.estado)
  const condicion = condicionCancelacion(t.estado, t.inicioISO, momentoCancelacion)

  const ejecutar = async (accion: () => Promise<unknown>, mensaje: string, icono: string) => {
    try {
      await mutar(accion)
      toast(mensaje, icono)
      setModal(null)
      turno.recargar()
    } catch (e) {
      toast(explicarConflictoTurno(e), 'alert')
    } finally {
      void cliente.invalidateQueries({ queryKey: ['familia'] })
    }
  }

  const mutar = accion.mutateAsync
  const acciones = ejemplo ? <Note>Turno de ejemplo</Note> : (
    <>
      {t.estado === 'DRAFT' && <Button variante="pri" icon="send" cargando={ocupado} onClick={() => ejecutar(() => publicarTurno(t.id), 'Turno publicado', 'send')}>Publicar</Button>}
      {['DRAFT', 'PUBLISHED', 'CLAIMED'].includes(t.estado) && (
        <Button variante="danger" icon="x" onClick={() => {
          accion.reset()
          setMomentoCancelacion(Date.now())
          setModal('cancelar')
        }}>Cancelar</Button>
      )}
      {['PUBLISHED', 'CLAIMED', 'IN_PROGRESS'].includes(t.estado) && (
        <Button icon="qr" onClick={() => navegar(`/familia/turnos/${t.id}/qr`)}>Generar QR</Button>
      )}
      {['PUBLISHED', 'CLAIMED', 'IN_PROGRESS', 'COMPLETED'].includes(t.estado) && (
        <Button icon="scale" onClick={() => { accion.reset(); setModal('disputa') }}>Disputar</Button>
      )}
    </>
  )

  return (
    <>
      <PageHeader
        title={<><button type="button" className="ib" aria-label="Atrás" onClick={() => navegar('/familia/turnos')}><Icon name="back" /></button>{t.tipo} · {t.para}</>}
        actions={acciones}
      />

      {disputa?.turno === t.id && <Note tone="ok">Disputa abierta · ID <code>{disputa.id}</code></Note>}
      {!ejemplo && (t.estado === 'DRAFT' || t.estado === 'PUBLISHED') && <AvisoMetodoPago />}
      <Card hi hero>
        <div className="row between" style={{ marginBottom: 26 }}>
          <div className="meta" style={{ gap: '10px 18px', margin: 0 }}>
            <Meta icon="cal">{t.diaSemana} {t.dia} {t.mes}</Meta>
            <Meta icon="clock">{t.inicio}–{t.fin}</Meta>
            <Meta icon="pin">{t.direccion ?? 'Ubicación de ejemplo'}</Meta>
          </div>
          <StateBadge estado={t.estado} />
        </div>
        <Steps estado={t.estado} horas={ejemplo ? HORAS_ESTADO : undefined} />
      </Card>

      {t.tareas && t.tareas.length > 0 && (
        <Card style={{ marginTop: 16 }}>
          <b>Tareas del turno ({t.tareas.length})</b>

          <ul className="issue49-tareas-detalle">
            {t.tareas.map((tarea, indice) => (
              <li key={`${tarea.descripcion}-${indice}`}>
                {tarea.descripcion} —{' '}
                {tarea.obligatoria ? 'Obligatoria' : 'Opcional'}
              </li>
            ))}
          </ul>
        </Card>
      )}
      {t.auditoria && <div style={{ marginTop: 16 }}><Note tone="warn" icon="pill">Falta registrar la medicina. Pago en revisión.</Note></div>}
      {ejemplo && t.estado === 'COMPLETED' && (
        <div style={{ marginTop: 16 }}><Note icon="clock">Puedes abrir una disputa durante las 24 h previas a la liquidación. Quedan <b>23 h 12 min</b>.</Note></div>
      )}

      {ejemplo && idx >= 3 && !cancelado && (
        <Section title="Llegada" icon="pin">
          <Stats cols3>
            <Tile icon="pin" value="38 m" label="distancia" />
            <Tile icon="clock" value="09:04" label="a tiempo" />
            <Tile icon="qr" value="QR" label="válido" />
          </Stats>
        </Section>
      )}

      <Section title="Detalles" icon="list">
        <IGrid min={280}>
          {c ? (
            <button type="button" className="icard col" onClick={() => navegar(`/familia/cuidadores/${c.id}`)}>
              <span className="row" style={{ width: '100%' }}>
                <Avatar iniciales={c.iniciales} />
                <span className="grow"><b>{c.nombre}</b><span className="sub" style={{ display: 'block' }}>{c.rol}</span></span>
                <Icon name="chev" size="s" />
              </span>
              <span className="chips">{c.certificaciones.map((x) => <Flag key={x} tone="ok" icon="check">{x}</Flag>)}</span>
            </button>
          ) : (
            <div className="icard col"><span className="ti neu"><Icon name="search" size="l" /></span><b>{t.cuidadorId ? 'Cuidador asignado' : 'Buscando cuidador'}</b></div>
          )}
          <div className="icard col">
            <span className="row between" style={{ width: '100%' }}>
              <span className="row"><span className="ti ok"><Icon name="lock" size="l" /></span><b>Pago</b></span>
              <b style={{ fontSize: '1.25rem' }}>{dinero(pago.bruto)}</b>
            </span>
            <span style={{ width: '100%' }}>
              <span className="sl"><span className="mute">{dinero(t.tarifa)} × {t.horas} h</span><span>{dinero(pago.base)}</span></span>
              <span className="sl"><span className="mute">Bono</span><span>{dinero(t.bono)}</span></span>
              <span className="sl"><span className="mute">Comisión (10 %)</span><span>{dinero(pago.comision)}</span></span>
              <span className="sl tot"><span>Neto al cuidador</span><span>{dinero(pago.neto)}</span></span>
            </span>
          </div>
        </IGrid>
      </Section>

      {ejemplo && <Section title="Tareas" icon="list">
        <Stats>
          {Object.entries(TAREAS).map(([k, [icono, etiqueta]]) => {
            const hecha = idx >= 4 && !(t.auditoria && k === 'pill')
            return <Tile key={k} icon={hecha ? 'check' : icono} value={etiqueta} label={hecha ? 'hecho' : k === 'pill' ? '12:30' : 'pendiente'} tone={hecha ? 'ok' : k === 'pill' ? 'warn' : 'neu'} />
          })}
        </Stats>
      </Section>}

      {ejemplo && idx >= 4 && !t.auditoria && (
        <Section title="Registro de cuidado" icon="book">
          <IGrid min={220}>
            <IconCard icon="pill" title="Medicina 12:30" sub="tomada" />
            <IconCard icon="alert" tone="warn" title="Mareo al pararse" sub="riesgo medio" />
            <IconCard icon="door" tone="neu" title="Puerta abierta" sub="ya cerrada" />
            <IconCard icon="heart" tone="neu" title="Signos vitales" sub="no registrados" />
            <IconCard icon="smile" title="Ánimo" sub="7/10" />
          </IGrid>
        </Section>
      )}

      {/* Cancelar turno */}
      <Modal abierto={modal === 'cancelar'} titulo="Cancelar turno" subtitulo={`${t.id} · ${t.tipo}`} icono="x" onCerrar={() => setModal(null)}>
        <div style={{ margin: '14px 0' }}>
          {condicion === 'penalizacion' && <Note tone="bad" icon="alert">Penalización estimada de <b>{dinero(penalizacion)}</b> (10 %).</Note>}
          {condicion === 'sin-costo' && <Note tone="ok" icon="check">{t.estado === 'DRAFT' ? 'Cancelar este borrador no tiene costo.' : 'Faltan más de 24 horas. La cancelación no tiene costo.'}</Note>}
          {condicion === 'iniciada' && <Note tone="warn" icon="clock">Ya pasó la hora de inicio del turno asignado. La cancelación está cerrada.</Note>}
          {condicion === 'por-confirmar' && <Note tone="warn" icon="clock">La API confirmará la condición de cancelación.</Note>}
        </div>
        <div className="ilab"><Icon name="pen" size="s" />Motivo</div>
        <Textarea etiqueta="Motivo de la cancelación" rows={3} maxLength={120} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Cuéntanos por qué cancelas" />
        <div className="sub" style={{ textAlign: 'right' }}>{motivo.length}/120</div>
        {modal === 'cancelar' && accion.error && <p role="alert">{explicarConflictoTurno(accion.error)}</p>}
        <div className="iact">
          <Button onClick={() => setModal(null)}>Volver</Button>
          <Button variante="dsolid" icon="x" cargando={ocupado} disabled={condicion === 'iniciada' || motivo.trim().length < 3 || ocupado} onClick={() => {
            const ahora = Date.now()
            setMomentoCancelacion(ahora)
            if (condicionCancelacion(t.estado, t.inicioISO, ahora) === condicion) {
              void ejecutar(() => cancelarTurno(t.id, motivo), 'Turno cancelado', 'x')
            }
          }}>Confirmar cancelación</Button>
        </div>
      </Modal>

      {/* Abrir disputa */}
      <Modal abierto={modal === 'disputa'} titulo="Abrir disputa" subtitulo={`${t.id} · el pago queda retenido`} icono="scale" onCerrar={() => setModal(null)}>
        <div className="ilab"><Icon name="list" size="s" />Motivo</div>
        <div className="chips">{MOTIVOS_DISPUTA.map((m) => <Chip key={m} activo={motivoDisputa === m} onClick={() => setMotivoDisputa(m)}>{m}</Chip>)}</div>
        <div className="ilab"><Icon name="pen" size="s" />Descripción</div>
        <Textarea etiqueta="Descripción de la disputa" rows={4} maxLength={150 - motivoDisputa.length - 2} value={detalle} onChange={(e) => setDetalle(e.target.value)} placeholder="Cuéntanos qué pasó" />
        {modal === 'disputa' && accion.error && <p role="alert">{explicarConflictoTurno(accion.error)}</p>}
        <div className="iact">
          <Button onClick={() => setModal(null)}>Cancelar</Button>
          <Button variante="dsolid" icon="send" cargando={ocupado} disabled={detalle.trim().length < 10 || ocupado || motivoDisputa.length + 2 + detalle.trim().length > 150} onClick={() => ejecutar(async () => {
            const respuesta = await abrirDisputa(t.id, motivoDisputa, detalle)
            setDisputa({ turno: t.id, id: respuesta.ID_DISPUTA })
          }, 'Disputa abierta', 'scale')}>Enviar disputa</Button>
        </div>
      </Modal>
    </>
  )
}
