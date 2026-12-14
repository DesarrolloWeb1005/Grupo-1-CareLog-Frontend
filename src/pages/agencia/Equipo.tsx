import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Avatar, Button, Estado, Flag, IGrid, Icon, Meta, Modal, Note, PageHeader, Section, Stats, Tile, useToast } from '../../components/ui'
import { verificarCertificacion } from '../../servicios/sistema'
import { habilitarCuidador, listarEquipo } from '../../servicios/consultas'
import { useConsulta } from '../../lib/useConsulta'
import { inicialesDeNombre } from '../../lib/fechas'

/** Equipo de la agencia: verificar certificaciones y habilitar cuidadores para tomar turnos. */
export function Equipo() {
  const toast = useToast()
  const consulta = useConsulta('agencia-equipo', listarEquipo, 30_000)
  const [abierto, setAbierto] = useState<string | null>(null)
  const accion = useMutation({
    mutationFn: (ejecutar: () => Promise<unknown>) => ejecutar(),
    onSuccess: () => { void consulta.refetch() },
    onError: error => toast(error.message, 'alert'),
  })

  if (consulta.isPending) return <Estado tipo="cargando" />
  if (consulta.error) return <Estado tipo="error" detalle={consulta.error.message} accion={<Button sm icon="refresh" onClick={() => void consulta.refetch()}>Reintentar</Button>} />
  const datos = consulta.data
  const actual = datos.find(m => m.ID_USER === abierto)
  const porVerificar = datos.flatMap(m => m.CERTIFICACIONES).filter(c => !c.VERIFICADA).length

  return (
    <>
      <PageHeader title="Equipo" actions={<Button icon="plus" disabled>Invitaciones aún no disponibles</Button>} />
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
          <div key={c.ID_CUIDADOR_CERT} className="irow">
            <span className="grow"><Icon name="shield" size="s" /><b>{c.NOMBRE}</b>{c.FECHA_VENCIMIENTO && <span className="sub">vence {c.FECHA_VENCIMIENTO.slice(0, 10)}</span>}</span>
            {c.VERIFICADA ? <Flag tone="ok" icon="check">Verificada</Flag> : (
              <Button sm variante="pri" icon="check" disabled={accion.isPending} onClick={() => accion.mutate(() => verificarCertificacion(c.ID_CUIDADOR_CERT))}>Aprobar</Button>
            )}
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
