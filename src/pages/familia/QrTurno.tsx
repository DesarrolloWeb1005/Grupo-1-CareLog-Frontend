import { useEffect, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router'
import { Bar, Button, Card, Estado, Flag, Icon, Note, PageHeader, Tabs, useToast } from '../../components/ui'
import { QRCodeSVG } from 'qrcode.react'
import { explicarConflictoTurno, generarQr, obtenerTurno } from '../../servicios/turnos'
import { useFamiliaQuery } from './useFamiliaQuery'
import { fechas } from '../../lib/fechas'
import { VENTANA_MINUTOS } from '../../servicios/turnoEnCurso'
import { descargarQr } from '../../lib/descargarQr'

const VIGENCIA = 300

/** QR de check-in (turno asignado) o check-out (turno en curso), con cuenta regresiva de 300 s. */
export function QrTurno() {
  const { id = '' } = useParams()
  return <GeneradorQr key={id} id={id} />
}

function GeneradorQr({ id }: { id: string }) {
  const navegar = useNavigate()
  const cliente = useQueryClient()
  const toast = useToast()
  const turno = useFamiliaQuery('turno', () => obtenerTurno(id), [id])
  const [seleccion, setSeleccion] = useState<'entrada' | 'salida' | null>(null)
  const tipo = seleccion ?? (turno.datos?.estado === 'IN_PROGRESS' ? 'salida' : 'entrada')
  const [ahora, setAhora] = useState(Date.now)
  const qr = useMutation({
    mutationFn: (tipo: 'entrada' | 'salida') => generarQr(id, tipo),
    onSuccess: () => {
      setAhora(Date.now())
      void cliente.invalidateQueries({ queryKey: ['familia'] })
    },
  })
  // Un código de entrada no sirve cuando la pantalla ya pasó a salida.
  const token = qr.isSuccess && qr.variables === tipo ? qr.data.token : null
  const restante = qr.data ? Math.max(0, Math.ceil((qr.data.vence - ahora) / 1000)) : 0
  const activo = Boolean(token) && restante > 0
  const generando = qr.isPending

  useEffect(() => {
    if (!activo) return
    const actualizar = () => setAhora(Date.now())
    const t = window.setInterval(actualizar, 1000)
    document.addEventListener('visibilitychange', actualizar)
    return () => {
      window.clearInterval(t)
      document.removeEventListener('visibilitychange', actualizar)
    }
  }, [activo])

  const zonaQr = useRef<HTMLDivElement>(null)
  const volver = () => navegar(`/familia/turnos/${id}`)
  if (turno.cargando) return <Estado tipo="cargando" />
  if (turno.error || !turno.datos) return <Estado tipo="error" detalle={turno.error ?? undefined} accion={<Button sm onClick={volver}>Volver</Button>} />
  if (!['CLAIMED', 'IN_PROGRESS'].includes(turno.datos.estado))
    return <Estado tipo="vacio" titulo={['COMPLETED', 'SETTLED'].includes(turno.datos.estado) ? 'Este turno ya terminó' : 'El QR requiere un turno asignado o en curso'} accion={<Button sm onClick={volver}>Volver al turno</Button>} />

  const expirado = restante <= 0 && !!token
  const mm = String(Math.floor(restante / 60)).padStart(2, '0')
  const ss = String(restante % 60).padStart(2, '0')

  return (
    <>
      <PageHeader title={<><button type="button" className="ib" aria-label="Atrás" onClick={volver}><Icon name="back" /></button>{`QR de ${tipo}`}</>} />
      <Card hi style={{ textAlign: 'center', display: 'grid', gap: 16, justifyItems: 'center', padding: 32 }}>
        <Tabs
          valor={tipo}
          opciones={[{ valor: 'entrada', etiqueta: 'Entrada', icon: 'qr' }, { valor: 'salida', etiqueta: 'Salida', icon: 'qr' }]}
          onChange={opcion => {
            if (generando || tipo === opcion) return
            setSeleccion(opcion)
            qr.reset()
          }}
        />
        <div>
          <b>{turno.datos.tipo}</b>
          <div className="sub">Inicia {fechas.completa(turno.datos.inicioISO!)}</div>
        </div>
        <Flag tone="ok" icon="qr">{tipo === 'entrada' ? 'Check-in' : 'Check-out'}</Flag>
        {tipo === 'entrada' && turno.datos.inicioISO && Math.abs(Date.parse(turno.datos.inicioISO) - ahora) > VENTANA_MINUTOS * 60_000 && (
          <Note tone="warn" icon="clock">El cuidador solo puede marcar su llegada desde {VENTANA_MINUTOS} minutos antes hasta {VENTANA_MINUTOS} minutos después del inicio.</Note>
        )}
        {expirado || !token ? (
          <div style={{ width: 240, height: 240, display: 'grid', placeItems: 'center', background: 'var(--sunken)', borderRadius: 12 }}>
            {generando ? <span className="spin" /> : <Icon name="qr" size="xl" />}
          </div>
        ) : <div className="issue52-qr-real" ref={zonaQr}>
            <QRCodeSVG
              value={token}
              size={240}
              level="L"
              marginSize={4}
              title="Código QR del turno"
            />
          </div>}
        <div style={{ width: 240 }}>
          <Bar value={(restante / VIGENCIA) * 100} color={restante < 60 ? 'var(--danger)' : 'var(--acc)'} />
          <div className="mono" style={{ marginTop: 6 }} aria-live="off">{expirado ? 'Expirado' : token ? `Vence en ${mm}:${ss}` : ''}</div>
        </div>
        {expirado && <Note tone="warn" icon="clock">El QR expiró. Genera uno nuevo para que el cuidador pueda escanearlo.</Note>}
        {qr.isError && <p role="alert">{explicarConflictoTurno(qr.error)}</p>}
        <div className="qr-acciones">
          <Button variante="pri" icon={token ? 'refresh' : 'qr'} cargando={generando} disabled={generando} onClick={() => qr.mutate(tipo)}>
            {token ? 'Generar nuevo' : 'Generar QR'}
          </Button>
          {activo && <Button icon="inbox" onClick={() => descargarQr(zonaQr.current?.querySelector('svg'), `qr-${tipo}.png`).catch(() => toast('No se pudo descargar el QR', 'alert'))}>Descargar QR</Button>}
          {activo && <Button icon="check" onClick={() => void navigator.clipboard.writeText(token!).then(() => toast('Código copiado', 'check'), () => toast('No se pudo copiar el código', 'alert'))}>Copiar código</Button>}
        </div>
        <p className="sub" style={{ maxWidth: 360 }}>Muestra este código al cuidador. Solo funciona una vez y estando a menos de 100 m del domicilio.</p>
      </Card>
    </>
  )
}
