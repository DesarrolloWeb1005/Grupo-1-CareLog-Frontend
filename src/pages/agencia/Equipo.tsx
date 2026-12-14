import { useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Avatar, Button, Estado, Flag, IGrid, Icon, Meta, Input, Modal, Note, PageHeader, Section, Stats, Textarea, Tile, useToast } from '../../components/ui'
import { verificarCertificacion } from '../../servicios/sistema'
import { habilitarCuidador, listarEquipo } from '../../servicios/consultas'
import { useConsulta } from '../../lib/useConsulta'
import { invitarCuidador, rechazarCertificacion } from '../../servicios/operaciones'
import { inicialesDeNombre } from '../../lib/fechas'

/** Equipo de la agencia: verificar certificaciones y habilitar cuidadores para tomar turnos. */
export function Equipo() {
  const toast = useToast()
  const consulta = useConsulta('agencia-equipo', listarEquipo, 30_000)
  const [abierto, setAbierto] = useState<string | null>(null)
  const [rechazo, setRechazo] = useState<{ id: string; motivo: string } | null>(null)
  const [invitando, setInvitando] = useState(false)
  const accion = useMutation({
    mutationFn: (ejecutar: () => Promise<unknown>) => ejecutar(),
    onSuccess: () => { setRechazo(null); void consulta.refetch() },
    onError: error => toast(error.message, 'alert'),
  })

  if (consulta.isPending) return <Estado tipo="cargando" />
  if (consulta.error) return <Estado tipo="error" detalle={consulta.error.message} accion={<Button sm icon="refresh" onClick={() => void consulta.refetch()}>Reintentar</Button>} />
  const datos = consulta.data
  const actual = datos.find(m => m.ID_USER === abierto)
  const porVerificar = datos.flatMap(m => m.CERTIFICACIONES).filter(c => !c.VERIFICADA).length

  return (
    <>
      <PageHeader title="Equipo" actions={<Button variante="pri" icon="plus" onClick={() => setInvitando(true)}>Invitar cuidador</Button>} />
      {invitando && <Invitar onCerrar={() => setInvitando(false)} />}
      <Stats cols3>
        <Tile icon="users" value={datos.length} label="cuidadores" />
        <Tile icon="check" value={datos.filter(m => m.VERIFICADO).length} label="habilitados" />
        <Tile icon="alert" value={porVerificar} label="certificaciones por revisar" tone="warn" />
      </Stats>

      <Section title="Cuidadores" icon="users">
        {datos.length === 0 && <Estado tipo="vacio" titulo="Aún no hay cuidadores" detalle="Aparecen cuando completan su perfil." />}
        <IGrid min={200}>
          {datos.map(m => (
            <button key={m.ID_USER} type="button" className="icard col center" onClick={() => setAbierto(m.ID_USER)}>
              <span style={{ margin: '0 auto' }}><Avatar iniciales={inicialesDeNombre(m.NOMBRE)} size={56} /></span>
              <span><b style={{ display: 'block' }}>{m.NOMBRE}</b><span className="sub">{m.CORREO}</span></span>
              <span className="row" style={{ gap: 6, justifyContent: 'center' }}>
                <Meta icon="award">{m.CERTIFICACIONES.length} cert.</Meta>
                <Meta icon="clock">{m.PUNTUALIDAD === null ? 'sin llegadas' : `${m.PUNTUALIDAD} %`}</Meta>
                {m.VERIFICADO ? <Flag tone="ok" icon="check">Habilitado</Flag> : <Flag tone="warn" icon="lock">Sin habilitar</Flag>}
              </span>
            </button>
          ))}
        </IGrid>
      </Section>

      <Modal abierto={!!actual} titulo={actual?.NOMBRE ?? ''} subtitulo={actual?.CORREO} icono="user" onCerrar={() => setAbierto(null)}>
        <div className="ilab"><Icon name="award" size="s" />Certificaciones</div>
        {actual?.CERTIFICACIONES.length === 0 && <Note>No ha registrado certificaciones.</Note>}
        {actual?.CERTIFICACIONES.map(c => (
          <div key={c.ID_CUIDADOR_CERT}>
            <div className="irow">
              <span className="grow"><Icon name="shield" size="s" /><b>{c.NOMBRE}</b>{c.FECHA_VENCIMIENTO && <span className="sub">vence {c.FECHA_VENCIMIENTO.slice(0, 10)}</span>}</span>
              {c.URL_DOCUMENTO?.startsWith('https://')
                ? <a className="btn sm" href={c.URL_DOCUMENTO} target="_blank" rel="noopener noreferrer">Ver documento</a>
                : <span className="sub">Sin documento</span>}
              {c.VERIFICADA ? <Flag tone="ok" icon="check">Verificada</Flag> : c.MOTIVO_RECHAZO ? <Flag tone="bad" icon="x">Rechazada</Flag> : <>
                <Button sm variante="pri" icon="check" disabled={accion.isPending} onClick={() => accion.mutate(() => verificarCertificacion(c.ID_CUIDADOR_CERT))}>Aprobar</Button>
                <Button sm variante="danger" icon="x" disabled={accion.isPending} onClick={() => setRechazo({ id: c.ID_CUIDADOR_CERT, motivo: '' })}>Rechazar</Button>
              </>}
            </div>
            {c.MOTIVO_RECHAZO && <p className="sub">Motivo: {c.MOTIVO_RECHAZO}</p>}
            {rechazo?.id === c.ID_CUIDADOR_CERT && <>
              <Textarea etiqueta="Motivo del rechazo" rows={2} maxLength={150} value={rechazo.motivo} placeholder="Motivo del rechazo" onChange={e => setRechazo({ id: rechazo.id, motivo: e.target.value })} />
              <div className="iact">
                <Button sm onClick={() => setRechazo(null)}>Volver</Button>
                <Button sm variante="dsolid" disabled={!rechazo.motivo.trim() || accion.isPending} onClick={() => accion.mutate(() => rechazarCertificacion(rechazo.id, rechazo.motivo.trim()))}>Confirmar rechazo</Button>
              </div>
            </>}
          </div>
        ))}
        {actual && (
          <div className="iact">
            <Button variante={actual.VERIFICADO ? 'danger' : 'pri'} icon={actual.VERIFICADO ? 'x' : 'check'} cargando={accion.isPending} disabled={accion.isPending}
              onClick={() => accion.mutate(() => habilitarCuidador(actual.ID_USER, !actual.VERIFICADO))}>
              {actual.VERIFICADO ? 'Deshabilitar' : 'Habilitar para tomar turnos'}
            </Button>
          </div>
        )}
      </Modal>
    </>
  )
}

/** No hay envío de correo: la agencia copia el enlace y lo comparte. */
function Invitar({ onCerrar }: { onCerrar: () => void }) {
  const toast = useToast()
  const [correo, setCorreo] = useState('')
  const invitacion = useMutation({ mutationFn: invitarCuidador })
  const enlace = invitacion.data
    ? `${location.origin}/login?invitacion=${invitacion.data.TOKEN}&correo=${encodeURIComponent(invitacion.data.CORREO)}`
    : ''

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (correo.trim() && !invitacion.isPending) invitacion.mutate(correo.trim())
  }

  return (
    <Modal abierto titulo="Invitar cuidador" subtitulo="El enlace vence en 7 días y sirve una vez" icono="users" onCerrar={onCerrar}>
      {enlace ? <>
        <Note icon="mail">Comparte este enlace con {invitacion.data!.CORREO}. No se vuelve a mostrar.</Note>
        <Input etiqueta="Enlace de invitación" readOnly value={enlace} onFocus={e => e.target.select()} />
        <div className="iact">
          <Button onClick={onCerrar}>Cerrar</Button>
          <Button variante="pri" icon="check" onClick={() => void navigator.clipboard.writeText(enlace).then(() => toast('Enlace copiado', 'check'), () => toast('No se pudo copiar; selecciona el enlace', 'alert'))}>Copiar enlace</Button>
        </div>
      </> : (
        <form className="issue50-form" onSubmit={enviar}>
          <Input type="email" etiqueta="Correo del cuidador" placeholder="correo@ejemplo.com" value={correo} onChange={e => setCorreo(e.target.value)} />
          {invitacion.error && <p role="alert">{invitacion.error.message}</p>}
          <Button type="submit" variante="pri" icon="send" cargando={invitacion.isPending} disabled={!correo.trim() || invitacion.isPending}>Crear invitación</Button>
        </form>
      )}
    </Modal>
  )
}
