import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Bar, Button, Card, Estado, Flag, Icon, Note, PageHeader } from '../../components/ui'
import { QRCodeSVG } from 'qrcode.react'
import { generarQr, obtenerTurno } from '../../servicios/turnos'
import { useAsync } from '../../lib/useAsync'

const VIGENCIA = 300

/** QR de check-in (turno asignado) o check-out (turno en curso), con cuenta regresiva de 300 s. */
export function QrTurno() {
  const { id = '' } = useParams()
  const navegar = useNavigate()
  const turno = useAsync(() => obtenerTurno(id), [id])
  const [token, setToken] = useState<string | null>(null)
  const [restante, setRestante] = useState(0)
  const [generando, setGenerando] = useState(false)

  const tipo = turno.datos?.estado === 'CLAIMED' ? 'entrada' : turno.datos?.estado === 'IN_PROGRESS' ? 'salida' : null

  const generar = useCallback(async () => {
    if (!tipo) return
    setGenerando(true)
    const r = await generarQr(id, tipo)
    setToken(r.token)
    setRestante(r.expiraEn)
    setGenerando(false)
  }, [id, tipo])

  useEffect(() => {
    if (tipo) void generar()
  }, [tipo, generar])

  useEffect(() => {
    if (!token || restante <= 0) return
    const t = window.setTimeout(() => setRestante((s) => s - 1), 1000)
    return () => window.clearTimeout(t)
  }, [token, restante])

  const volver = () => navegar(`/familia/turnos/${id}`)
  if (turno.cargando) return <Estado tipo="cargando" />
  if (turno.error || !turno.datos) return <Estado tipo="error" detalle={turno.error ?? undefined} accion={<Button sm onClick={volver}>Volver</Button>} />
  if (!tipo) return <Estado tipo="vacio" titulo="Este turno no necesita QR ahora" detalle="El QR de entrada se genera con el turno asignado y el de salida con el turno en curso." accion={<Button sm onClick={volver}>Volver al turno</Button>} />

  const expirado = restante <= 0 && !!token
  const mm = String(Math.floor(restante / 60)).padStart(2, '0')
  const ss = String(restante % 60).padStart(2, '0')

  return (
    <>
      <PageHeader title={<><button type="button" className="ib" aria-label="Atrás" onClick={volver}><Icon name="back" /></button>{`QR de ${tipo}`}</>} />
      <Card hi style={{ textAlign: 'center', display: 'grid', gap: 16, justifyItems: 'center', padding: 32 }}>
        <Flag tone="ok" icon="qr">{tipo === 'entrada' ? 'Check-in' : 'Check-out'} · {id}</Flag>
        {expirado || !token ? (
          <div style={{ width: 240, height: 240, display: 'grid', placeItems: 'center', background: 'var(--sunken)', borderRadius: 12 }}>
            {generando ? <span className="spin" /> : <Icon name="qr" size="xl" />}
          </div>
        ) : <div className="issue52-qr-real">
            <QRCodeSVG
              value={token}
              size={240}
              level="M"
              marginSize={4}
              title="Código QR del turno"
            />
          </div>}
        <div style={{ width: 240 }}>
          <Bar value={(restante / VIGENCIA) * 100} color={restante < 60 ? 'var(--danger)' : 'var(--acc)'} />
          <div className="mono" style={{ marginTop: 6 }} aria-live="off">{expirado ? 'Expirado' : `Vence en ${mm}:${ss}`}</div>
        </div>
        {expirado && <Note tone="warn" icon="clock">El QR expiró. Genera uno nuevo para que el cuidador pueda escanearlo.</Note>}
        <Button variante="pri" icon="refresh" cargando={generando} onClick={generar}>Generar nuevo</Button>
        <p className="sub" style={{ maxWidth: 360 }}>Muestra este código al cuidador. Solo funciona una vez y estando a menos de 100 m del domicilio.</p>
      </Card>
    </>
  )
}
