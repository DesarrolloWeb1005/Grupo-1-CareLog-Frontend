import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useMutation } from '@tanstack/react-query'
import { Button, Estado, IGrid, Icon, Meta, Modal, Note, PageHeader, Section, StateBadge, Stats, Textarea, Tile, useToast } from '../../components/ui'
import { soltarTurno } from '../../servicios/cuidador'
import { listarTurnosApi, type TurnoApi } from '../../servicios/consultas'
import { useConsulta } from '../../lib/useConsulta'
import { ErrorApi } from '../../lib/errores'
import { calcularPago, dinero } from '../../lib/pagos'
import { fechas, iconoDeTurno } from '../../lib/fechas'

const DIA = 86_400_000

function semanaActual() {
  const hoy = new Date(`${fechas.clave(Date.now())}T12:00:00-06:00`)
  const lunes = hoy.getTime() - ((hoy.getUTCDay() + 6) % 7) * DIA
  return Array.from({ length: 7 }, (_, i) => new Date(lunes + i * DIA).toISOString())
}

/** Agenda semanal + turnos asignados con la acción Soltar (`POST /shifts/cancel`). */
export function Agenda() {
  const navegar = useNavigate()
  const toast = useToast()
  const consulta = useConsulta('turnos-cuidador', listarTurnosApi, 30_000)
  const [soltando, setSoltando] = useState<TurnoApi | null>(null)
  const [motivo, setMotivo] = useState('')
  const cancelar = useMutation({
    mutationFn: ({ id, detalle }: { id: string; detalle: string }) => soltarTurno(id, detalle),
    onSuccess: turno => {
      toast(turno.ESTADO === 'CANCELLED_WITH_PENALTY' ? 'Turno cancelado con penalización' : 'Turno cancelado sin cargo', 'x')
      setSoltando(null)
      setMotivo('')
      void consulta.refetch()
    },
  })

  if (consulta.isPending) return <Estado tipo="cargando" />
  if (consulta.error) return <Estado tipo="error" detalle={consulta.error.message} accion={<Button sm icon="refresh" onClick={() => void consulta.refetch()}>Reintentar</Button>} />
  const turnos = [...consulta.data].sort((a, b) => a.FECHA_HORA_INICIO.localeCompare(b.FECHA_HORA_INICIO))
  const dias = semanaActual()
  const vigentes = turnos.filter(t => !t.ESTADO.startsWith('CANCELLED'))
  const deSemana = vigentes.filter(t => dias.some(d => fechas.clave(d) === fechas.clave(t.FECHA_HORA_INICIO)))
  const hoy = fechas.clave(Date.now())
  const ocupada = cancelar.isPending
  const errorCancelar = cancelar.error instanceof ErrorApi && cancelar.error.status === 409
    ? `El turno cambió o ya no permite cancelar. ${cancelar.error.message}`
    : cancelar.error?.message

  return (
    <>
      <PageHeader title="Agenda" />

      <div className="week">
        {dias.map(d => (
          <div key={d} className={`wd ${fechas.clave(d) === hoy ? 'today' : ''}`}>
            <h4><span>{fechas.diaSemana(d)}</span><b style={{ color: 'var(--text)', fontSize: '1.1rem' }}>{fechas.dia(d)}</b></h4>
            {deSemana.filter(t => fechas.clave(t.FECHA_HORA_INICIO) === fechas.clave(d)).map(t => (
              <div key={t.ID_TURNO} className={`blk ${t.ESTADO === 'IN_PROGRESS' ? 'live' : ''}`} role="button" tabIndex={0}
                onClick={() => navegar(`/cuidador/en-curso?turno=${t.ID_TURNO}`)}
                onKeyDown={e => e.key === 'Enter' && navegar(`/cuidador/en-curso?turno=${t.ID_TURNO}`)}>
                <b>{t.PACIENTE}</b>
                <Meta icon="clock">{fechas.hora(t.FECHA_HORA_INICIO)}</Meta>
                <div style={{ marginTop: 6 }}><Icon name={iconoDeTurno(t.TITULO)} size="s" /></div>
              </div>
            ))}
          </div>
        ))}
      </div>

      <Section title="Asignados" icon="check">
        {turnos.length === 0 ? <Estado tipo="vacio" titulo="No tienes turnos asignados" /> : (
          <IGrid min={300}>
            {turnos.map(t => (
              <div key={t.ID_TURNO} className="icard">
                <span className={`ti ${t.ESTADO.startsWith('CANCELLED') ? 'bad' : 'ok'}`}><Icon name={iconoDeTurno(t.TITULO)} size="l" /></span>
                <span className="grow"><b>{t.PACIENTE}</b><span className="sub" style={{ display: 'block' }}>{fechas.corta(t.FECHA_HORA_INICIO)} · {fechas.horario(t.FECHA_HORA_INICIO, t.FECHA_HORA_FIN)}</span></span>
                <StateBadge estado={t.ESTADO} />
                {['CLAIMED', 'IN_PROGRESS'].includes(t.ESTADO) && <Button sm onClick={() => navegar(`/cuidador/en-curso?turno=${t.ID_TURNO}`)}>Abrir turno</Button>}
                {t.ESTADO === 'CLAIMED' && <Button sm variante="danger" icon="x" onClick={() => {
                  setMotivo('')
                  cancelar.reset()
                  setSoltando(t)
                }}>Soltar</Button>}
              </div>
            ))}
          </IGrid>
        )}
      </Section>

      <Section title="Resumen de la semana" icon="activity">
        <Stats>
          <Tile icon="cal" value={deSemana.length} label="turnos" />
          <Tile icon="clock" value={`${deSemana.reduce((s, t) => s + t.HORAS_ESTIMADAS, 0)} h`} label="programadas" />
          <Tile icon="dollar" value={dinero(deSemana.reduce((s, t) => s + calcularPago({ tarifa: t.TARIFA_BASE_HORA, horas: t.HORAS_ESTIMADAS, bono: t.BONO_URGENCIA }).neto, 0))} label="estimado" />
        </Stats>
      </Section>

      <Modal abierto={!!soltando} titulo="Soltar turno" subtitulo={soltando?.PACIENTE} icono="x" onCerrar={() => { if (!ocupada) setSoltando(null) }}>
        <div style={{ margin: '14px 0' }}>
          <Note tone="warn" icon="alert">La API aplicará las condiciones de cancelación del cuidador y devolverá el estado final.</Note>
        </div>
        <div className="ilab"><Icon name="pen" size="s" />Motivo</div>
        <Textarea etiqueta="Motivo" rows={3} maxLength={120} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Cuéntanos por qué lo sueltas" />
        <div className="sub" style={{ textAlign: 'right' }}>{motivo.length}/120</div>
        {errorCancelar && <p role="alert">{errorCancelar}</p>}
        <div className="iact">
          <Button disabled={ocupada} onClick={() => setSoltando(null)}>Volver</Button>
          <Button variante="dsolid" icon="x" cargando={ocupada} disabled={!soltando || !motivo.trim() || ocupada} onClick={() => {
            if (soltando) cancelar.mutate({ id: soltando.ID_TURNO, detalle: motivo })
          }}>Confirmar</Button>
        </div>
      </Modal>
    </>
  )
}
