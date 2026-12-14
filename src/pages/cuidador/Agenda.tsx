import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Estado, IGrid, Icon, Modal, Note, PageHeader, Section, StateBadge, Textarea, useToast } from '../../components/ui'
import { listarAsignados, soltarTurno, type AsignacionCuidador } from '../../servicios/cuidador'
import { useSesion } from '../../context/SesionContext'
import { ErrorApi } from '../../lib/errores'

/** Agenda semanal + turnos asignados con la acción Soltar (cancelar). Steve (S3): `POST /shifts/cancel`. */
export function Agenda() {
  const navegar = useNavigate()
  const toast = useToast()
  const { sesion } = useSesion()
  const cliente = useQueryClient()
  const queryKey = ['agenda-cuidador', sesion?.usuario.id]
  const asignados = useQuery({ queryKey, queryFn: ({ signal }) => listarAsignados(signal) })
  const [soltando, setSoltando] = useState<AsignacionCuidador | null>(null)
  const [motivo, setMotivo] = useState('')
  const cancelar = useMutation({
    mutationFn: ({ id, detalle }: { id: string; detalle: string }) => soltarTurno(id, detalle),
    onSuccess: turno => {
      toast(turno.ESTADO === 'CANCELLED_WITH_PENALTY' ? 'Turno cancelado con penalización' : 'Turno cancelado sin cargo', 'x')
      setSoltando(null)
      setMotivo('')
      void cliente.invalidateQueries({ queryKey })
    },
  })

  if (asignados.isPending) return <Estado tipo="cargando" />
  if (asignados.error || !asignados.data)
    return <Estado tipo="error" detalle={asignados.error?.message} accion={<Button sm icon="refresh" onClick={() => void asignados.refetch()}>Reintentar</Button>} />
  const ocupada = cancelar.isPending
  const errorCancelar = cancelar.error instanceof ErrorApi && cancelar.error.status === 409
    ? `El turno cambió o ya no permite cancelar. ${cancelar.error.message}`
    : cancelar.error?.message

  return (
    <>
      <PageHeader title="Agenda" />

      <Section title="Asignados" icon="check">
        {asignados.data.length === 0 ? <Estado tipo="vacio" titulo="No tienes turnos asignados" /> : (
          <IGrid min={300}>
            {asignados.data.map((a) => (
              <div key={a.id} className="icard">
                <span className={`ti ${a.soltado ? 'bad' : 'ok'}`}><Icon name={a.icono} size="l" /></span>
                <span className="grow"><b>{a.paciente}</b><span className="sub" style={{ display: 'block' }}>{a.diaSemana} {a.dia} · {a.horario}</span></span>
                <StateBadge estado={a.estado} />
                {['CLAIMED', 'IN_PROGRESS'].includes(a.estado) && <Button sm onClick={() => navegar(`/cuidador/en-curso?turno=${a.id}`)}>Abrir turno</Button>}
                {a.estado === 'CLAIMED' && <Button sm variante="danger" icon="x" onClick={() => {
                  setMotivo('')
                  cancelar.reset()
                  setSoltando(a)
                }}>Soltar</Button>}
              </div>
            ))}
          </IGrid>
        )}
      </Section>

      <Modal abierto={!!soltando} titulo="Soltar turno" subtitulo={soltando?.paciente} icono="x" onCerrar={() => { if (!ocupada) setSoltando(null) }}>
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
            if (soltando) cancelar.mutate({ id: soltando.id, detalle: motivo })
          }}>Confirmar</Button>
        </div>
      </Modal>
    </>
  )
}
