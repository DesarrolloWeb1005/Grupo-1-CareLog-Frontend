import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useMutation } from '@tanstack/react-query'
import { Button, Estado, IGrid, Icon, Meta, Modal, Note, PageHeader, Section, StateBadge, Stats, Tabs, Textarea, Tile, useToast } from '../../components/ui'
import { soltarTurno } from '../../servicios/cuidador'
import { listarTurnosApi, type TurnoApi } from '../../servicios/consultas'
import { useConsulta } from '../../lib/useConsulta'
import { ErrorApi } from '../../lib/errores'
import { calcularPago, dinero } from '../../lib/pagos'
import { fechas, iconoDeTurno } from '../../lib/fechas'

const DIA = 86_400_000

const DIAS_SEMANA = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom']
const mesLargo = new Intl.DateTimeFormat('es-HN', { month: 'long', year: 'numeric', timeZone: 'America/Tegucigalpa' })

/** Mediodía en Honduras (UTC-6, sin horario de verano) para sumar días sin saltos. */
const mediodia = (clave: string) => Date.parse(`${clave}T12:00:00-06:00`)
const lunesDe = (ms: number) => ms - ((new Date(ms).getUTCDay() + 6) % 7) * DIA
const diasDesde = (ms: number, cantidad: number) => Array.from({ length: cantidad }, (_, i) => new Date(ms + i * DIA).toISOString())

/** Los 7 días de la semana de `ancla`, o las semanas completas que cubren su mes. */
function diasVisibles(vista: Vista, ancla: string) {
  if (vista === 'semana') return diasDesde(lunesDe(mediodia(ancla)), 7)
  const [anio, mes] = ancla.split('-').map(Number)
  const primero = mediodia(`${ancla.slice(0, 7)}-01`)
  const inicio = lunesDe(primero)
  const ocupados = Math.round((primero - inicio) / DIA) + new Date(Date.UTC(anio, mes, 0)).getUTCDate()
  return diasDesde(inicio, Math.ceil(ocupados / 7) * 7)
}

function moverAncla(vista: Vista, ancla: string, pasos: number) {
  if (vista === 'semana') return fechas.clave(mediodia(ancla) + pasos * 7 * DIA)
  const [anio, mes] = ancla.split('-').map(Number)
  return new Date(Date.UTC(anio, mes - 1 + pasos, 1)).toISOString().slice(0, 10)
}

type Vista = 'semana' | 'mes'

/** Agenda por semana o mes + turnos asignados con la acción Soltar (`POST /shifts/cancel`). */
export function Agenda() {
  const navegar = useNavigate()
  const toast = useToast()
  const consulta = useConsulta('turnos-cuidador', listarTurnosApi, 8_000)
  const [soltando, setSoltando] = useState<TurnoApi | null>(null)
  const [motivo, setMotivo] = useState('')
  const [vista, setVista] = useState<Vista>('semana')
  const [ancla, setAncla] = useState(() => fechas.clave(Date.now()))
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
  const dias = diasVisibles(vista, ancla)
  const vigentes = turnos.filter(t => !t.ESTADO.startsWith('CANCELLED'))
  const delDia = (d: string) => vigentes.filter(t => fechas.clave(t.FECHA_HORA_INICIO) === fechas.clave(d))
  // El resumen cuenta solo la semana mostrada, o solo los días del mes (no los de relleno).
  const delPeriodo = vista === 'semana'
    ? dias.flatMap(delDia)
    : vigentes.filter(t => fechas.clave(t.FECHA_HORA_INICIO).startsWith(ancla.slice(0, 7)))
  const periodo = vista === 'mes'
    ? mesLargo.format(mediodia(ancla))
    : `${fechas.dia(dias[0])} ${fechas.mes(dias[0])} – ${fechas.dia(dias[6])} ${fechas.mes(dias[6])} ${fechas.clave(dias[6]).slice(0, 4)}`
  const abrir = (id: string) => navegar(`/cuidador/en-curso?turno=${id}`)
  const hoy = fechas.clave(Date.now())
  const ocupada = cancelar.isPending
  const errorCancelar = cancelar.error instanceof ErrorApi && cancelar.error.status === 409
    ? `El turno cambió o ya no permite cancelar. ${cancelar.error.message}`
    : cancelar.error?.message

  return (
    <>
      <PageHeader title="Agenda" />

      <div className="agenda-nav">
        <div className="row">
          <button type="button" className="ib" aria-label={vista === 'mes' ? 'Mes anterior' : 'Semana anterior'} onClick={() => setAncla(a => moverAncla(vista, a, -1))}><Icon name="back" /></button>
          <b className="agenda-periodo" aria-live="polite">{periodo}</b>
          <button type="button" className="ib agenda-siguiente" aria-label={vista === 'mes' ? 'Mes siguiente' : 'Semana siguiente'} onClick={() => setAncla(a => moverAncla(vista, a, 1))}><Icon name="back" /></button>
          <Button sm onClick={() => setAncla(hoy)}>Hoy</Button>
        </div>
        <Tabs valor={vista} onChange={setVista} opciones={[{ valor: 'semana', etiqueta: 'Semana' }, { valor: 'mes', etiqueta: 'Mes' }]} />
      </div>

      {vista === 'semana' ? (
        <div className="week">
          {dias.map(d => (
            <div key={d} className={`wd ${fechas.clave(d) === hoy ? 'today' : ''}`}>
              <h4><span>{fechas.diaSemana(d)}</span><b style={{ color: 'var(--text)', fontSize: '1.1rem' }}>{fechas.dia(d)}</b></h4>
              {delDia(d).map(t => (
                <div key={t.ID_TURNO} className={`blk ${t.ESTADO === 'IN_PROGRESS' ? 'live' : ''}`} role="button" tabIndex={0}
                  onClick={() => abrir(t.ID_TURNO)}
                  onKeyDown={e => e.key === 'Enter' && abrir(t.ID_TURNO)}>
                  <b>{t.PACIENTE}</b>
                  <Meta icon="clock">{fechas.hora(t.FECHA_HORA_INICIO)}</Meta>
                  <div style={{ marginTop: 6 }}><Icon name={iconoDeTurno(t.TITULO)} size="s" /></div>
                </div>
              ))}
            </div>
          ))}
        </div>
      ) : (
        <div className="mes">
          {DIAS_SEMANA.map(d => <span key={d} className="mes-cab">{d}</span>)}
          {dias.map(d => {
            const clave = fechas.clave(d)
            return (
              <div key={d} className={`mes-dia ${clave === hoy ? 'today' : ''} ${clave.startsWith(ancla.slice(0, 7)) ? '' : 'fuera'}`}>
                <button type="button" className="mes-num" aria-label={`Ver la semana del ${fechas.corta(d)}`} onClick={() => { setAncla(clave); setVista('semana') }}>{fechas.dia(d)}</button>
                {delDia(d).map(t => (
                  <button key={t.ID_TURNO} type="button" className={`mes-turno ${t.ESTADO === 'IN_PROGRESS' ? 'live' : ''}`}
                    title={`${t.PACIENTE} · ${fechas.horario(t.FECHA_HORA_INICIO, t.FECHA_HORA_FIN)}`} onClick={() => abrir(t.ID_TURNO)}>
                    <b>{fechas.hora(t.FECHA_HORA_INICIO)}</b> <span>{t.PACIENTE}</span>
                  </button>
                ))}
              </div>
            )
          })}
        </div>
      )}

      <Section title="Asignados" icon="check">
        {turnos.length === 0 ? <Estado tipo="vacio" titulo="No tienes turnos asignados" /> : (
          <IGrid min={300}>
            {turnos.map(t => (
              <div key={t.ID_TURNO} className="icard col">
                <span className="row" style={{ width: '100%', alignItems: 'flex-start' }}>
                  <span className={`ti ${t.ESTADO.startsWith('CANCELLED') ? 'bad' : 'ok'}`}><Icon name={iconoDeTurno(t.TITULO)} size="l" /></span>
                  <span className="grow"><b>{t.TITULO}</b><span className="sub" style={{ display: 'block' }}>{t.PACIENTE}</span><span className="sub" style={{ display: 'block' }}>{fechas.corta(t.FECHA_HORA_INICIO)} · {fechas.horario(t.FECHA_HORA_INICIO, t.FECHA_HORA_FIN)}</span></span>
                </span>
                <span className="agenda-pie">
                  <StateBadge estado={t.ESTADO} />
                  {['CLAIMED', 'IN_PROGRESS'].includes(t.ESTADO) && (
                    <span className="agenda-acciones">
                      <Button sm onClick={() => navegar(`/cuidador/en-curso?turno=${t.ID_TURNO}`)}>Abrir turno</Button>
                      {t.ESTADO === 'CLAIMED' && <Button sm variante="danger" icon="x" onClick={() => {
                        setMotivo('')
                        cancelar.reset()
                        setSoltando(t)
                      }}>Soltar</Button>}
                    </span>
                  )}
                </span>
              </div>
            ))}
          </IGrid>
        )}
      </Section>

      <Section title={vista === 'mes' ? 'Resumen del mes' : 'Resumen de la semana'} icon="activity">
        <Stats>
          <Tile icon="cal" value={delPeriodo.length} label="turnos" />
          <Tile icon="clock" value={`${delPeriodo.reduce((s, t) => s + t.HORAS_ESTIMADAS, 0)} h`} label="programadas" />
          <Tile icon="dollar" value={dinero(delPeriodo.reduce((s, t) => s + calcularPago({ tarifa: t.TARIFA_BASE_HORA, horas: t.HORAS_ESTIMADAS, bono: t.BONO_URGENCIA }).neto, 0))} label="estimado" />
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
