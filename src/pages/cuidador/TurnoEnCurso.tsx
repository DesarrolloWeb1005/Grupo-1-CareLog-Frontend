import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button, Card, Chip, Flag, Icon, PageHeader, Stats, Switch, Textarea, Tile, useToast } from '../../components/ui'
import { ModalIncidente } from '../../components/ModalIncidente'
import { MAX_NOTA, RADIO_METROS, VENTANA_MINUTOS, cerrarTurno, confirmarLlegada } from '../../servicios/turnoEnCurso'
import { useDictado } from '../../lib/useDictado'
import { dinero } from '../../lib/pagos'
import { TAREAS } from '../../mocks/turnos'

const NOTA_CON_MEDICINA = 'Comió la mitad del almuerzo, tomó la medicina de la presión a las 12:30.'
const NOTA_SIN_MEDICINA = 'Ayudé con el baño y caminamos.'

/**
 * Turno en curso: 1) llegada (QR + distancia), 2) tareas, 3) cierre con nota y QR de salida.
 * Steve (S4): GPS real con `navigator.geolocation`, escáner de QR con la cámara,
 * `POST /shifts/check-in` y `POST /shifts/check-out`. Hoy la distancia y los QR se simulan.
 */
export function TurnoEnCurso() {
  const navegar = useNavigate()
  const toast = useToast()
  const [incidente, setIncidente] = useState(false)

  // Paso 1
  const [distancia, setDistancia] = useState(38)
  const [minutos] = useState(4)
  const [qrEntrada, setQrEntrada] = useState(false)
  const [llego, setLlego] = useState(false)
  const [confirmando, setConfirmando] = useState(false)

  // Paso 2
  const [tareas, setTareas] = useState<Record<string, boolean>>({ bath: true, food: true, pill: false, walk: false })

  // Paso 3
  const [nota, setNota] = useState('')
  const [conMedicina, setConMedicina] = useState(true)
  const [qrSalida, setQrSalida] = useState(false)
  const [cerrando, setCerrando] = useState(false)
  const [resultado, setResultado] = useState<{ enRevision: boolean; pagoNeto: number } | null>(null)
  const dictado = useDictado((t) => setNota((n) => (n ? `${n} ${t}` : t)))

  const dentroRadio = distancia <= RADIO_METROS
  const dentroVentana = Math.abs(minutos) <= VENTANA_MINUTOS
  const puedeLlegar = dentroRadio && dentroVentana && qrEntrada && !llego
  const hechas = Object.values(tareas).filter(Boolean).length
  const hora = new Date(2026, 11, 7, 9, minutos).toTimeString().slice(0, 5)

  const llegada = async () => {
    setConfirmando(true)
    try {
      await confirmarLlegada({ distancia, minutos, qrLeido: qrEntrada })
      setLlego(true)
      toast('Llegada confirmada', 'pin')
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo confirmar', 'alert')
    } finally {
      setConfirmando(false)
    }
  }

  const cerrar = async () => {
    setCerrando(true)
    try {
      const r = await cerrarTurno({ nota, conMedicina, qrSalida, distancia })
      setResultado(r)
      toast('Turno cerrado', 'send')
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo cerrar el turno', 'alert')
    } finally {
      setCerrando(false)
    }
  }

  const dictar = () => {
    if (!dictado.soportado) return toast('Tu navegador no permite dictar. Escribe la nota.', 'mic')
    dictado.grabando ? dictado.detener() : dictado.iniciar()
  }

  const motivoBloqueo = !nota.trim() ? 'Escribe la nota' : !qrSalida ? 'Escanea el QR de salida' : !dentroRadio ? 'Estás a más de 100 m' : ''
  const angulo = -0.75
  const r = distancia * 0.7

  return (
    <>
      <PageHeader
        title="Turno en curso · Sra. Davis"
        actions={<>
          <Button icon="phone" onClick={() => toast('Llamando a la agencia', 'phone')}>Agencia</Button>
          <Button variante="danger" icon="alert" onClick={() => setIncidente(true)}>Incidente</Button>
        </>}
      />

      {/* 1 · Llegada */}
      <Card className="step">
        <div className={`stepn ${llego ? 'ok' : ''}`}>{llego ? <Icon name="check" size="s" /> : '1'}</div>
        <div className="grow">
          <div className="ct">Llegada{llego && <span className="r"><Flag tone="ok" icon="check">09:04</Flag></span>}</div>
          <div className="split" style={{ alignItems: 'stretch' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <Stats cols3>
                <Tile icon={dentroRadio ? 'check' : 'x'} value={`${distancia} m`} label={`≤ ${RADIO_METROS} m`} tone={dentroRadio ? 'ok' : 'bad'} />
                <Tile icon={dentroVentana ? 'check' : 'x'} value={hora} label={`±${VENTANA_MINUTOS} min`} tone={dentroVentana ? 'ok' : 'bad'} />
                <Tile icon={qrEntrada ? 'check' : 'x'} value="QR" label="código" tone={qrEntrada ? 'ok' : 'bad'} onClick={() => { setQrEntrada(true); toast('QR leído', 'qr') }} />
              </Stats>
              <label className="row sub" style={{ gap: 8 }}>
                <Icon name="cpu" size="s" />
                <input type="range" min={0} max={200} value={distancia} onChange={(e) => setDistancia(+e.target.value)} aria-label="Distancia simulada al domicilio" />
              </label>
              {!qrEntrada && !llego && <Button sm icon="camera" onClick={() => { setQrEntrada(true); toast('QR leído', 'qr') }}>Escanear QR del cliente</Button>}
              <Button block variante={llego ? undefined : 'pri'} icon="check" disabled={!puedeLlegar} cargando={confirmando} onClick={llegada} style={{ marginTop: 'auto' }}>
                {llego ? 'Confirmada' : 'Confirmar llegada'}
              </Button>
              {!llego && !puedeLlegar && <div className="sub">{!dentroRadio ? 'Acércate al domicilio (máx. 100 m).' : !dentroVentana ? 'Fuera de la ventana de ±15 min.' : 'Escanea el QR que muestra el cliente.'}</div>}
            </div>
            <div className="map" style={{ minHeight: 220 }}>
              <div className="fence" style={{ left: 'calc(50% - 70px)', top: 'calc(50% - 70px)', width: 140, height: 140 }} />
              <span className="mpin" style={{ left: '50%', top: '50%' }}><Icon name="home" /></span>
              <span style={{ position: 'absolute', width: 16, height: 16, borderRadius: '50%', background: 'var(--acc)', border: '3px solid #fff', left: `calc(50% + ${Math.cos(angulo) * r}px)`, top: `calc(50% + ${Math.sin(angulo) * r}px)`, transform: 'translate(-50%,-50%)' }} />
            </div>
          </div>
        </div>
      </Card>

      {/* 2 · Tareas */}
      <Card className="step">
        <div className="stepn">2</div>
        <div className="grow">
          <div className="ct">Tareas<span className="r sub">{hechas}/4</span></div>
          <div className="split" style={{ alignItems: 'center' }}>
            <div className="ring" style={{ background: 'conic-gradient(var(--acc) 0 55%,var(--sunken) 55% 100%)' }}>
              <div><b>1:52</b><div className="sub">restante</div></div>
            </div>
            <div>
              {Object.entries(TAREAS).map(([k, [icono, etiqueta]]) => (
                <div key={k} className="li click" role="checkbox" aria-checked={tareas[k]} tabIndex={0} onClick={() => setTareas((t) => ({ ...t, [k]: !t[k] }))} onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && setTareas((t) => ({ ...t, [k]: !t[k] }))}>
                  <span className={`ti ${tareas[k] ? 'ok' : k === 'pill' ? 'warn' : 'neu'}`} style={{ width: 30, display: 'grid', placeItems: 'center' }}><Icon name={tareas[k] ? 'check' : icono} size="l" /></span>
                  <b className="grow" style={tareas[k] ? { textDecoration: 'line-through', color: 'var(--mute)' } : undefined}>{etiqueta}</b>
                  {k === 'pill' && <Flag tone="warn">12:30</Flag>}
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* 3 · Cierre */}
      <Card className="step">
        <div className="stepn">3</div>
        <div className="grow">
          <div className="ct">Cierre</div>
          {resultado ? (
            <div className="split" style={{ alignItems: 'center' }}>
              <div className="center">
                <span className={`ti ${resultado.enRevision ? 'warn' : 'ok'}`}><Icon name={resultado.enRevision ? 'alert' : 'check'} size="xl" /></span>
                <h2 style={{ fontFamily: 'var(--f-display)', fontWeight: 500, margin: '8px 0 0' }}>{resultado.enRevision ? 'En revisión' : '¡Listo!'}</h2>
                <p className="sub">{resultado.enRevision ? 'La agencia revisa la nota antes de liberar el pago.' : 'Tu pago se libera en 24 h si no hay disputas.'}</p>
                <Button sm onClick={() => setResultado(null)}>Volver</Button>
              </div>
              <div className="g g2" style={{ gap: 10 }}>
                <Tile icon="pill" value={conMedicina ? '12:30' : '—'} label="medicina" tone={conMedicina ? 'ok' : 'warn'} />
                <Tile icon="alert" value="1" label="riesgo" tone="warn" />
                <Tile icon="heart" value="—" label="signos vitales" tone="neu" />
                <Tile icon="smile" value="7/10" label="ánimo" />
                <Tile icon="dollar" value={dinero(resultado.pagoNeto)} label="para ti" />
                <Tile icon="clock" value={conMedicina ? 'mar 13:02' : '—'} label="se paga" tone="neu" />
              </div>
              <Button variante="ghost" onClick={() => navegar('/cuidador/hoy')}>Ir a Hoy</Button>
            </div>
          ) : (
            <div className="split" style={{ alignItems: 'center' }}>
              <div className="center">
                <button type="button" className={`mic ${dictado.grabando ? 'rec' : ''}`} onClick={dictar} aria-label={dictado.grabando ? 'Detener dictado' : 'Dictar nota'}>
                  <Icon name={dictado.grabando ? 'x' : 'mic'} size="xl" />
                </button>
                <div className="sub" style={{ marginTop: 14 }}>{dictado.grabando ? 'Escuchando…' : 'Toca y cuenta cómo fue'}</div>
              </div>
              <div>
                <Textarea etiqueta="Nota del turno" value={nota} maxLength={MAX_NOTA} onChange={(e) => setNota(e.target.value)} placeholder="¿Cómo estuvo el turno? Medicinas, ánimo, algo importante…" />
                <div className="sub" style={{ textAlign: 'right' }} aria-live="polite">{nota.length.toLocaleString('es')}/{MAX_NOTA.toLocaleString('es')}</div>
                <div className="chips" style={{ margin: '10px 0 14px' }}>
                  <Chip activo={false} icon="pill" onClick={() => { setNota(NOTA_CON_MEDICINA); setConMedicina(true) }}>Con medicina</Chip>
                  <Chip activo={false} icon="x" onClick={() => { setNota(NOTA_SIN_MEDICINA); setConMedicina(false) }}>Sin medicina</Chip>
                </div>
                <div className="irow" style={{ paddingTop: 0 }}>
                  <span className="grow"><Icon name="pill" size="s" />Medicina administrada</span>
                  <Switch activo={conMedicina} onChange={setConMedicina} etiqueta="Medicina administrada" />
                </div>
                <div className="irow">
                  <span className="grow"><Icon name="qr" size="s" />QR de salida</span>
                  {qrSalida ? <Flag tone="ok" icon="check">Leído</Flag> : <Button sm icon="camera" onClick={() => { setQrSalida(true); toast('QR leído', 'qr') }}>Escanear</Button>}
                </div>
                <Button variante="pri" block icon="send" cargando={cerrando} disabled={!!motivoBloqueo} onClick={cerrar} style={{ marginTop: 10 }}>Enviar y cerrar</Button>
                {motivoBloqueo && <div className="sub" style={{ textAlign: 'center', marginTop: 6 }}>{motivoBloqueo}</div>}
              </div>
            </div>
          )}
        </div>
      </Card>

      <ModalIncidente abierto={incidente} onCerrar={() => setIncidente(false)} turno="SH-1042" />
    </>
  )
}
