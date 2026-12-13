import { useState } from 'react'
import { Avatar, Bar, Button, Estado, Flag, IGrid, Icon, Input, Meta, Modal, Note, PageHeader, Section, Stats, Textarea, Tile, useToast } from '../../components/ui'
import { invitarCuidador, listarEquipo, resolverCertificacionEjemplo, verificarCertificacion } from '../../servicios/sistema'
import { useAsync } from '../../lib/useAsync'
import type { MiembroEquipo } from '../../mocks/sistema'
import { AccionPorId } from './AccionPorId'

/** Equipo de la agencia. Cada cuidador abre su detalle con sus certificaciones (aprobar / rechazar con motivo). */
export function Equipo() {
  const toast = useToast()
  const { datos, cargando, error, recargar } = useAsync(listarEquipo)
  const [abierto, setAbierto] = useState<MiembroEquipo | null>(null)
  const [invitando, setInvitando] = useState(false)
  const [correo, setCorreo] = useState('')
  const [rechazando, setRechazando] = useState<string | null>(null)
  const [motivo, setMotivo] = useState('')
  const [ocupado, setOcupado] = useState(false)

  if (cargando) return <Estado tipo="cargando" />
  if (error || !datos) return <Estado tipo="error" detalle={error ?? undefined} accion={<Button sm icon="refresh" onClick={recargar}>Reintentar</Button>} />

  const actual = abierto ? datos.find((m) => m.id === abierto.id) ?? abierto : null
  const enRevision = datos.flatMap((m) => m.certs).filter((c) => c.estado === 'pendiente').length

  const decidir = async (certId: string, decision: 'aprobar' | 'rechazar') => {
    if (!actual) return
    setOcupado(true)
    try {
      await resolverCertificacionEjemplo(actual.id, certId, decision, motivo)
      toast(decision === 'aprobar' ? 'Certificación aprobada' : 'Certificación rechazada', decision === 'aprobar' ? 'check' : 'x')
      setRechazando(null)
      setMotivo('')
      recargar()
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo guardar', 'alert')
    } finally {
      setOcupado(false)
    }
  }

  return (
    <>
      <PageHeader title="Equipo" actions={<Button icon="plus" onClick={() => setInvitando(true)}>Simular invitación</Button>} />
      <AccionPorId titulo="Verificar certificación" campo="ID de la solicitud" icono="award"
        ayuda="Pide al cuidador el ID_CUIDADOR_CERT que recibe al registrar su certificación."
        ejecutar={async id => {
          const { ID_CUIDADOR_CERT, VERIFICADA } = await verificarCertificacion(id)
          return `${ID_CUIDADOR_CERT} · ${VERIFICADA ? 'Verificada' : 'Pendiente'}`
        }}
      />
      <p className="sub">Equipo de ejemplo · las acciones sobre estos cuidadores son simuladas.</p>
      <Stats>
        <Tile icon="users" value={24} label="activos" />
        <Tile icon="clock" value={3} label="certificaciones por vencer" tone="warn" />
        <Tile icon="alert" value={enRevision} label="en revisión" tone="bad" />
      </Stats>

      <Section title="Cuidadores" icon="users">
        <IGrid min={200}>
          {datos.map((m) => (
            <button key={m.id} type="button" className="icard col center" onClick={() => setAbierto(m)}>
              <span style={{ margin: '0 auto' }}><Avatar iniciales={m.iniciales} size={56} /></span>
              <span><b style={{ display: 'block' }}>{m.nombre}</b><span className="sub">{m.rol}</span></span>
              <span className="row" style={{ width: '100%', gap: 8 }}>
                <span className="ti ok"><Icon name="clock" size="s" /></span>
                <span className="grow"><Bar value={m.puntualidad} /></span>
                <b style={{ fontSize: '.8125rem' }}>{m.puntualidad} %</b>
              </span>
              <span className="row" style={{ gap: 6, justifyContent: 'center' }}>
                <Meta icon="award">{m.certificaciones} cert.</Meta>
                {m.aviso === 'vence' && <Flag tone="warn" icon="clock">Vence</Flag>}
                {m.aviso === 'riesgo' && <Flag tone="bad" icon="alert">Riesgo</Flag>}
              </span>
            </button>
          ))}
        </IGrid>
      </Section>

      <Modal abierto={!!actual} titulo={actual?.nombre ?? ''} subtitulo={actual ? `${actual.rol} · puntualidad ${actual.puntualidad} %` : ''} icono="user" onCerrar={() => { setAbierto(null); setRechazando(null) }}>
        <div className="ilab"><Icon name="award" size="s" />Certificaciones</div>
        {actual?.certs.map((c) => (
          <div key={c.id}>
            <div className="irow">
              <span className="grow"><Icon name="shield" size="s" /><b>{c.nombre}</b><span className="sub">{c.detalle}</span></span>
              {c.estado === 'verificada' && <Flag tone="ok" icon="check">Verificada</Flag>}
              {c.estado === 'por_vencer' && <Flag tone="warn" icon="clock">Por vencer</Flag>}
              {c.estado === 'pendiente' && rechazando !== c.id && (
                <span className="row" style={{ gap: 6 }}>
                  <Button sm variante="danger" icon="x" onClick={() => setRechazando(c.id)}>Rechazar</Button>
                  <Button sm variante="pri" icon="check" cargando={ocupado} onClick={() => decidir(c.id, 'aprobar')}>Aprobar</Button>
                </span>
              )}
            </div>
            {rechazando === c.id && (
              <div style={{ margin: '8px 0 12px' }}>
                <Textarea etiqueta="Motivo del rechazo" rows={2} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Explica por qué se rechaza" />
                <div className="row" style={{ justifyContent: 'flex-end', marginTop: 8 }}>
                  <Button sm onClick={() => setRechazando(null)}>Cancelar</Button>
                  <Button sm variante="dsolid" icon="x" cargando={ocupado} disabled={motivo.trim().length < 5} onClick={() => decidir(c.id, 'rechazar')}>Confirmar rechazo</Button>
                </div>
              </div>
            )}
          </div>
        ))}
        {actual?.aviso === 'riesgo' && <div style={{ marginTop: 12 }}><Note tone="bad" icon="alert">Puntualidad baja: revisa sus próximos turnos antes de que empiecen.</Note></div>}
      </Modal>

      <Modal abierto={invitando} titulo="Invitar cuidador" subtitulo="Le enviamos un enlace para unirse" icono="plus" onCerrar={() => setInvitando(false)}>
        <div style={{ margin: '14px 0' }}><Input icon="mail" etiqueta="Correo del cuidador" type="email" placeholder="cuidador@ejemplo.com" value={correo} onChange={(e) => setCorreo(e.target.value)} /></div>
        <div className="iact">
          <Button onClick={() => setInvitando(false)}>Cancelar</Button>
          <Button variante="pri" icon="send" disabled={!/^\S+@\S+\.\S+$/.test(correo)} onClick={async () => { await invitarCuidador(correo); toast('Invitación enviada', 'send'); setInvitando(false); setCorreo('') }}>Enviar</Button>
        </div>
      </Modal>
    </>
  )
}
