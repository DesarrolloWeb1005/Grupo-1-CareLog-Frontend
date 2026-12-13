import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Estado, Flag, IGrid, Icon, Input, Modal, PageHeader, useToast } from '../../components/ui'
import { useSesion } from '../../context/SesionContext'
import { ErrorApi } from '../../lib/errores'
import { listarCertificaciones, subirCertificacion, type CertificacionCatalogo } from '../../servicios/turnoEnCurso'

export function Certificaciones() {
  const toast = useToast()
  const cliente = useQueryClient()
  const { sesion } = useSesion()
  const key = ['certificaciones-enviadas', sesion?.usuario.id]
  const catalogo = useQuery({ queryKey: ['catalogo-certificaciones'], queryFn: ({ signal }) => listarCertificaciones(signal) })
  const { data: enviadas } = useQuery({ queryKey: key, queryFn: async () => [] as string[], initialData: [], staleTime: Infinity })
  const [seleccion, setSeleccion] = useState<CertificacionCatalogo | null>(null)
  const [documento, setDocumento] = useState('')
  const [emision, setEmision] = useState('')
  const [vencimiento, setVencimiento] = useState('')
  const solicitud = useMutation({
    mutationFn: subirCertificacion,
    onSuccess: (registro) => {
      cliente.setQueryData<string[]>(key, anteriores => [...(anteriores ?? []), registro.ID_CERTIFICACION])
      toast('Certificación enviada para verificación', 'check')
      setSeleccion(null)
    },
  })

  const abrir = (cert: CertificacionCatalogo) => {
    solicitud.reset()
    setDocumento('')
    setEmision('')
    setVencimiento('')
    setSeleccion(cert)
  }

  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!seleccion || solicitud.isPending) return
    solicitud.mutate({
      ID_CERTIFICACION: seleccion.ID_CERTIFICACION,
      URL_DOCUMENTO: documento.trim() || undefined,
      FECHA_EMISION: emision || undefined,
      FECHA_VENCIMIENTO: vencimiento || undefined,
    })
  }

  const error = solicitud.error instanceof ErrorApi && solicitud.error.status === 409
    ? 'Ya registraste esta certificación.'
    : solicitud.error?.message
  return (
    <>
      <PageHeader title="Certificaciones" />
      {catalogo.isPending ? <Estado tipo="cargando" /> : catalogo.error ? (
        <Estado tipo="error" detalle={catalogo.error.message} accion={<Button onClick={() => void catalogo.refetch()}>Reintentar</Button>} />
      ) : !catalogo.data?.length ? (
        <Estado tipo="vacio" titulo="El catálogo de certificaciones está vacío" />
      ) : (
        <IGrid min={200}>
          {catalogo.data.map(cert => (
            <div key={cert.ID_CERTIFICACION} className="icard col center">
              <span className="ti neu"><Icon name="award" size="xl" /></span>
              <div><b>{cert.NOMBRE}</b>{cert.DESCRIPCION && <p className="sub">{cert.DESCRIPCION}</p>}</div>
              {enviadas.includes(cert.ID_CERTIFICACION)
                ? <Flag tone="warn" icon="clock">Solicitud enviada</Flag>
                : <Button sm icon="plus" onClick={() => abrir(cert)}>Registrar certificación</Button>}
            </div>
          ))}
        </IGrid>
      )}

      <Modal abierto={Boolean(seleccion)} titulo={seleccion?.NOMBRE ?? 'Registrar certificación'} icono="award"
        onCerrar={() => { if (!solicitud.isPending) setSeleccion(null) }}>
        <form className="issue50-form" onSubmit={enviar}>
          <label>Fecha de emisión <Input type="date" etiqueta="Fecha de emisión" value={emision} onChange={e => setEmision(e.target.value)} /></label>
          <label>Fecha de vencimiento <Input type="date" etiqueta="Fecha de vencimiento" value={vencimiento} onChange={e => setVencimiento(e.target.value)} /></label>
          <label>Enlace HTTPS del documento (opcional)
            <Input type="url" etiqueta="Enlace HTTPS del documento" placeholder="https://…" value={documento} onChange={e => setDocumento(e.target.value)} maxLength={255} />
          </label>
          {error && <p role="alert">{error}</p>}
          <Button type="submit" variante="pri" cargando={solicitud.isPending} disabled={solicitud.isPending}>Enviar a revisión</Button>
        </form>
      </Modal>
    </>
  )
}
