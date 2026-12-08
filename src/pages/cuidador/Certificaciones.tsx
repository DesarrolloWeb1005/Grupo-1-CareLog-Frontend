import { useRef, useState } from 'react'
import { Button, Estado, Flag, IGrid, Icon, Modal, Note, PageHeader, useToast } from '../../components/ui'
import { listarCertificaciones, subirCertificacion } from '../../servicios/turnoEnCurso'
import { useAsync } from '../../lib/useAsync'
import type { Certificacion } from '../../mocks/cuenta'

const ESTADO: Record<Certificacion['estado'], { tono: 'ok' | 'warn' | 'neu' | 'bad'; icono: string; etiqueta: string }> = {
  verificada: { tono: 'ok', icono: 'shield', etiqueta: 'Verificada' },
  por_vencer: { tono: 'warn', icono: 'clock', etiqueta: 'Renovar' },
  pendiente: { tono: 'warn', icono: 'clock', etiqueta: 'En revisión' },
  rechazada: { tono: 'bad', icono: 'x', etiqueta: 'Rechazada' },
  sin_cargar: { tono: 'neu', icono: 'lock', etiqueta: 'Agregar' },
}

/** Mis certificaciones con su estado. Steve (S4): `GET /certifications` y `POST /certifications/me`. */
export function Certificaciones() {
  const toast = useToast()
  const { datos, cargando, error, recargar } = useAsync(listarCertificaciones)
  const [subiendo, setSubiendo] = useState<Certificacion | null>(null)
  const [archivo, setArchivo] = useState<File | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  if (cargando) return <Estado tipo="cargando" />
  if (error || !datos) return <Estado tipo="error" detalle={error ?? undefined} accion={<Button sm icon="refresh" onClick={recargar}>Reintentar</Button>} />

  const enviar = async () => {
    if (!subiendo) return
    setOcupado(true)
    await subirCertificacion(subiendo.id, archivo)
    setOcupado(false)
    toast('Documento enviado', 'upload')
    setSubiendo(null)
    setArchivo(null)
    recargar()
  }

  return (
    <>
      <PageHeader title="Certificaciones" actions={<Button variante="pri" icon="upload" onClick={() => setSubiendo(datos.find((c) => c.estado === 'sin_cargar') ?? datos[0])}>Subir documento</Button>} />
      <IGrid min={200}>
        {datos.map((c) => {
          const e = ESTADO[c.estado]
          return (
            <div key={c.id} className="icard col center">
              <span className={`ti ${e.tono}`}><Icon name={e.icono} size="xl" /></span>
              <span><b style={{ display: 'block' }}>{c.nombre}</b><span className="sub">{c.detalle}</span></span>
              {c.estado === 'verificada' || c.estado === 'pendiente'
                ? <Flag tone={e.tono} icon={c.estado === 'verificada' ? 'check' : 'clock'}>{e.etiqueta}</Flag>
                : <Button sm icon={c.estado === 'por_vencer' ? 'upload' : 'plus'} onClick={() => setSubiendo(c)}>{e.etiqueta}</Button>}
            </div>
          )
        })}
      </IGrid>
      {datos.some((c) => c.estado === 'sin_cargar') && <div style={{ marginTop: 20 }}><Note icon="lock">Sin "Traslado": 1 turno bloqueado cerca.</Note></div>}

      <Modal abierto={!!subiendo} titulo={`Subir ${subiendo?.nombre ?? ''}`} subtitulo="La agencia lo revisa y te avisa" icono="upload" onCerrar={() => setSubiendo(null)}>
        <div style={{ margin: '14px 0' }}>
          <input ref={input} type="file" accept="application/pdf,image/*" hidden onChange={(e) => setArchivo(e.target.files?.[0] ?? null)} aria-label="Documento" />
          <Button block icon="upload" onClick={() => input.current?.click()}>{archivo ? archivo.name : 'Elegir PDF o foto'}</Button>
        </div>
        <div className="iact">
          <Button onClick={() => setSubiendo(null)}>Cancelar</Button>
          <Button variante="pri" icon="send" cargando={ocupado} disabled={!archivo} onClick={enviar}>Enviar</Button>
        </div>
      </Modal>
    </>
  )
}
