import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button, Estado, Flag, IGrid, Icon, Meta, Modal, Note, PageHeader, Section, StateBadge, Stats, Textarea, Tile, useToast } from '../../components/ui'
import { listarAsignados, obtenerSemana, soltarTurno } from '../../servicios/cuidador'
import { useAsync } from '../../lib/useAsync'
import type { Asignado } from '../../mocks/cuidador'
import { dinero } from '../../lib/pagos'

/** Agenda semanal + turnos asignados con la acción Soltar (cancelar). Steve (S3): `POST /shifts/cancel`. */
export function Agenda() {
  const navegar = useNavigate()
  const toast = useToast()
  const semana = useAsync(obtenerSemana)
  const asignados = useAsync(listarAsignados)
  const [soltando, setSoltando] = useState<Asignado | null>(null)
  const [motivo, setMotivo] = useState('')
  const [ocupado, setOcupado] = useState(false)

  if (semana.cargando || asignados.cargando) return <Estado tipo="cargando" />
  if (semana.error || asignados.error || !semana.datos || !asignados.datos)
    return <Estado tipo="error" detalle={semana.error ?? asignados.error ?? undefined} accion={<Button sm icon="refresh" onClick={asignados.recargar}>Reintentar</Button>} />

  const penaliza = !!soltando && soltando.horasRestantes <= 24

  const confirmar = async () => {
    if (!soltando) return
    setOcupado(true)
    try {
      const r = await soltarTurno(soltando.id, motivo)
      toast(r.conPenalizacion ? 'Turno soltado con penalización · reservas avisadas' : 'Turno soltado sin cargo · reservas avisadas', 'x')
      setSoltando(null)
      setMotivo('')
      asignados.recargar()
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo soltar el turno', 'alert')
    } finally {
      setOcupado(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Agenda"
        actions={<><button type="button" className="ib" aria-label="Semana anterior"><Icon name="back" /></button><b>7 – 13 dic</b><button type="button" className="ib" aria-label="Semana siguiente"><Icon name="chev" /></button></>}
      />

      <div className="week">
        {semana.datos.map((d) => (
          <div key={d.numero} className={`wd ${d.hoy ? 'today' : ''}`}>
            <h4><span>{d.diaSemana}</span><b style={{ color: 'var(--text)', fontSize: '1.1rem' }}>{d.numero}</b></h4>
            {d.bloques.map((b) => (
              <div key={b.turnoId} className={`blk ${b.enCurso ? 'live' : ''}`} role="button" tabIndex={0} onClick={() => navegar(b.enCurso ? '/cuidador/en-curso' : '/cuidador/hoy')} onKeyDown={(e) => e.key === 'Enter' && navegar(b.enCurso ? '/cuidador/en-curso' : '/cuidador/hoy')}>
                <b>{b.paciente}</b>
                <Meta icon="clock">{b.hora}</Meta>
                <div style={{ marginTop: 6 }}><Icon name={b.icono} size="s" /></div>
              </div>
            ))}
          </div>
        ))}
      </div>

      <Section title="Asignados" icon="check">
        {asignados.datos.length === 0 ? <Estado tipo="vacio" titulo="No tienes turnos asignados" /> : (
          <IGrid min={300}>
            {asignados.datos.map((a) => (
              <div key={a.id} className="icard">
                <span className={`ti ${a.soltado ? 'bad' : 'ok'}`}><Icon name={a.icono} size="l" /></span>
                <span className="grow"><b>{a.paciente}</b><span className="sub" style={{ display: 'block' }}>{a.diaSemana} {a.dia} · {a.horario}</span></span>
                {a.soltado ? <StateBadge estado="CANCELLED_WITH_PENALTY" /> : (
                  <Button sm variante="danger" icon="x" onClick={() => setSoltando(a)} title="Soltar un turno asignado puede tener penalización">Soltar</Button>
                )}
              </div>
            ))}
          </IGrid>
        )}
      </Section>

      <Section title="Esta semana" icon="activity">
        <Stats>
          <Tile icon="cal" value="3" label="turnos" />
          <Tile icon="clock" value="12 h" label="programadas" />
          <Tile icon="dollar" value={dinero(1260)} label="estimado" />
        </Stats>
      </Section>

      <Modal abierto={!!soltando} titulo="Soltar turno" subtitulo={soltando ? `${soltando.paciente} · ${soltando.diaSemana} ${soltando.dia}` : ''} icono="x" onCerrar={() => setSoltando(null)}>
        <div style={{ margin: '14px 0' }}>
          {penaliza
            ? <Note tone="bad" icon="alert">Con penalización: faltan menos de 24 h. Se avisará a las reservas y afectará tu puntaje.</Note>
            : <Note tone="ok" icon="check">Sin costo: faltan más de 24 h para el turno.</Note>}
        </div>
        <div className="ilab"><Icon name="pen" size="s" />Motivo</div>
        <Textarea etiqueta="Motivo" rows={3} maxLength={120} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Cuéntanos por qué lo sueltas" />
        <div className="sub" style={{ textAlign: 'right' }}>{motivo.length}/120</div>
        <div className="row" style={{ marginTop: 6 }}><Flag tone={penaliza ? 'bad' : 'ok'} icon={penaliza ? 'alert' : 'check'}>{penaliza ? 'Con penalización' : 'Sin costo'}</Flag></div>
        <div className="iact">
          <Button onClick={() => setSoltando(null)}>Volver</Button>
          <Button variante="dsolid" icon="x" cargando={ocupado} disabled={motivo.trim().length < 3} onClick={confirmar}>Confirmar</Button>
        </div>
      </Modal>
    </>
  )
}
