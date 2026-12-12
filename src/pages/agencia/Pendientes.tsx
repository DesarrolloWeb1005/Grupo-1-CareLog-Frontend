import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { Avatar, Bar, Button, Card, Chip, Confirmar, Flag, IGrid, Icon, Note, PageHeader, Tile, useToast } from '../../components/ui'
import { liberarPago, liquidarDisputa, pedirAclaracion, usePendientes } from '../../servicios/agencia'
import { dinero, COMISION } from '../../lib/pagos'
import { EVIDENCIA_DISPUTA, FACTORES_RIESGO, RESERVAS, TIPOS_PENDIENTE, type Pendiente, type TipoPendiente } from '../../mocks/agencia'

type Filtro = 'all' | TipoPendiente

/**
 * Bandeja de pendientes: lista a la izquierda/arriba y detalle del elemento (auditoría, disputa o riesgo).
 * Steve (S5): `PUT /care-records/:id/review` y `PUT /disputes/:id/resolve`; las lecturas aún no existen.
 */
export function Pendientes() {
  const toast = useToast()
  const { state } = useLocation() as { state: { filtro?: Filtro; id?: string } | null }
  const todos = usePendientes()
  const [filtro, setFiltro] = useState<Filtro>(state?.filtro ?? 'all')
  const [elegido, setElegido] = useState<string | undefined>(state?.id)
  const detalleRef = useRef<HTMLDivElement>(null)

  const lista = todos.filter((p) => filtro === 'all' || p.tipo === filtro)
  const actual = lista.find((p) => p.id === elegido) ?? lista[0]
  const [titulo, icono] = TIPOS_PENDIENTE[filtro]

  useEffect(() => {
    if (state?.id) detalleRef.current?.scrollIntoView({ block: 'start' })
  }, [state?.id])

  const elegir = (id: string) => {
    setElegido(id)
    detalleRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <>
      <PageHeader
        title="Pendientes"
        actions={
          <div className="tabs ic" role="tablist">
            {(Object.entries(TIPOS_PENDIENTE) as [Filtro, [string, string]][]).map(([k, [l, i]]) => (
              <button key={k} type="button" role="tab" aria-selected={filtro === k} aria-pressed={filtro === k} aria-label={l} title={l} onClick={() => setFiltro(k)}>
                <Icon name={i} />
              </button>
            ))}
          </div>
        }
      />

      <div className="sh" style={{ marginTop: 4 }}>
        <h2><Icon name={icono} />{titulo}<Flag>{lista.length}</Flag></h2>
        <b>{dinero(lista.reduce((a, p) => a + p.monto, 0))}</b>
      </div>

      {lista.length === 0 ? (
        <Card style={{ textAlign: 'center', padding: 60 }}>
          <span className="ti ok"><Icon name="check" size="xl" /></span>
          <b style={{ display: 'block', marginTop: 8 }}>Nada pendiente</b>
        </Card>
      ) : (
        <>
          <IGrid min={260}>
            {lista.map((p) => (
              <button key={p.id} type="button" className={`icard ${p.id === actual?.id ? 'sel' : ''}`} onClick={() => elegir(p.id)}>
                <span className={`ti ${p.tono}`}><Icon name={p.icono} size="l" /></span>
                <span className="grow"><b>{p.titulo}</b><span className="sub" style={{ display: 'block' }}>{p.id} · {p.hace}</span></span>
                <b>{dinero(p.monto)}</b>
              </button>
            ))}
          </IGrid>
          <div ref={detalleRef} style={{ scrollMarginTop: 90, marginTop: 24 }}>
            {actual && <Detalle key={actual.id} p={actual} toast={toast} />}
          </div>
        </>
      )}
    </>
  )
}

function Encabezado({ p }: { p: Pendiente }) {
  return (
    <div className="row" style={{ marginBottom: 20 }}>
      <span className={`ti ${p.tono}`}><Icon name={p.icono} size="xl" /></span>
      <div className="grow"><b style={{ fontSize: '1.25rem' }}>{p.titulo}</b><div className="sub">{p.id} · {p.quien} · {p.hace}</div></div>
      <Flag tone="warn" icon="lock">{dinero(p.monto)}</Flag>
    </div>
  )
}

function Detalle({ p, toast }: { p: Pendiente; toast: (m: string, i?: string) => void }) {
  if (p.tipo === 'audit') return <Auditoria p={p} toast={toast} />
  if (p.tipo === 'disp') return <Disputa p={p} toast={toast} />
  return <Riesgo p={p} />
}

function Auditoria({ p, toast }: { p: Pendiente; toast: (m: string, i?: string) => void }) {
  const [confirmar, setConfirmar] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const liberar = async () => {
    if (ocupado) return
    setOcupado(true)

    try {
      await liberarPago(p.id)

      setConfirmar(false)
      toast(`Pago de ${dinero(p.monto)} liberado`, 'check')
    } catch (e) {
      toast(
        e instanceof Error
          ? e.message
          : 'No se pudo liberar el pago.',
        'alert',
      )
    } finally {
      setOcupado(false)
    }
  }
  return (
    <Card hi>
      <Encabezado p={p} />
      <div className="split">
        <div>
         <div className="lab"><Icon name="pen" size="s" />Nota</div>
          <div className="tile static" style={{ fontSize: '.9375rem', color: 'var(--text-2)', minHeight: 0 }}>“{p.nota}”</div>
        </div>
        <div>
          <div className="lab"><Icon name="cpu" size="s" />IA</div>
          {p.ia?.map(([i, t, l]) => (
            <div key={l} className="li"><span className={`ti ${t}`} style={{ width: 30, display: 'grid', placeItems: 'center' }}><Icon name={i} size="l" /></span><div className="grow"><b style={{ fontSize: '.9rem' }}>{l}</b></div></div>
          ))}
        </div>
      </div>
      <div className="row" style={{ marginTop: 22, gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
        <Button variante="danger" icon="scale" onClick={() => toast('Disputa abierta', 'scale')}>Disputa</Button>
        <Button icon="send" onClick={async () => { await pedirAclaracion(p.id); toast('Aclaración pedida', 'send') }}>Preguntar</Button>
        <Button variante="pri" icon="check" onClick={() => setConfirmar(true)}>Liberar {dinero(p.monto)}</Button>
      </div>
      <Confirmar
        abierto={confirmar}
        titulo="Liberar pago"
        subtitulo={`${p.id} · ${p.quien}`}
        icono="check"
        textoConfirmar={`Liberar ${dinero(p.monto)}`}
        cargando={ocupado}
        onConfirmar={liberar}
        onCerrar={() => {
          if (!ocupado) setConfirmar(false)
        }}
      >
        <div className="sl">
          <span>Turno</span>
          <b>{p.id}</b>
        </div>

        <div className="sl">
          <span>Destinatario</span>
          <b>{p.quien}</b>
        </div>

        <div className="sl tot">
          <span>Monto a liberar</span>
          <b>{dinero(p.monto)}</b>
        </div>

        <div style={{ marginTop: 14 }}>
          <Note tone="warn" icon="alert">
            Se aprobará el registro y se liberará el pago.
            Esta operación no se podrá deshacer.
          </Note>
        </div>
      </Confirmar>
    </Card>
  )
}

function Disputa({ p, toast }: { p: Pendiente; toast: (m: string, i?: string) => void }) {
  const [reparto, setReparto] = useState(65)
  const [confirmar, setConfirmar] = useState(false)
  const [ocupado, setOcupado] = useState(false)

  const alCuidador = +(p.monto * reparto / 100).toFixed(2)
  const comision = +(alCuidador * COMISION).toFixed(2)
  const reembolso = +(p.monto - alCuidador).toFixed(2)
  // Nunca se reparte más de lo retenido: cuidador (neto) + comisión + familia = monto retenido.
  const total = +(alCuidador - comision + reembolso + comision).toFixed(2)
  const valido = total <= p.monto

  const liquidar = async () => {
    setOcupado(true)
    try {
      await liquidarDisputa(p.id, reparto)
      toast('Disputa resuelta', 'scale')
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se pudo liquidar', 'alert')
      setOcupado(false)
      setConfirmar(false)
    }
  }

  return (
    <Card hi>
      <Encabezado p={p} />
      <div className="split">
        <div>
          <div className="lab"><Icon name="list" size="s" />Evidencia</div>
          {EVIDENCIA_DISPUTA.map(([i, t, l, s]) => (
            <div key={l} className="li"><span className={`ti ${t}`} style={{ width: 30, display: 'grid', placeItems: 'center' }}><Icon name={i} size="l" /></span><div className="grow"><b style={{ fontSize: '.9rem' }}>{l}</b>{s && <div className="sub">{s}</div>}</div></div>
          ))}
        </div>
        <div>
          <div className="lab"><Icon name="scale" size="s" />Reparto · {reparto}/{100 - reparto}</div>
          <input type="range" min={0} max={100} step={5} value={reparto} onChange={(e) => setReparto(+e.target.value)} aria-label="Porcentaje al cuidador" />
          <div className="chips" style={{ margin: '10px 0 14px' }}>
            {([[100, 'Cuidador'], [67, 'Horas'], [50, '50/50'], [0, 'Familia']] as const).map(([v, l]) => <Chip key={l} activo={reparto === v} onClick={() => setReparto(v)}>{l}</Chip>)}
          </div>
          <div className="g g3" style={{ gap: 8 }}>
            <Tile icon="award" value={dinero(alCuidador - comision)} label="cuidador" />
            <Tile icon="users" value={dinero(reembolso)} label="familia" tone="neu" />
            <Tile icon="dollar" value={dinero(comision)} label="plataforma" tone="neu" />
          </div>
          <div className="sub" style={{ marginTop: 8 }}>Fondos retenidos: {dinero(p.monto)}</div>
          <Button variante="pri" block icon="check" disabled={!valido} onClick={() => setConfirmar(true)} style={{ marginTop: 14 }}>Liquidar</Button>
        </div>
      </div>
      <Confirmar abierto={confirmar} titulo="Liquidar disputa" subtitulo={`${p.id} · ${p.quien}`} icono="scale" textoConfirmar="Confirmar reparto" cargando={ocupado} onConfirmar={liquidar} onCerrar={() => setConfirmar(false)}>
        <div className="sl"><span className="mute">Al cuidador (neto)</span><b>{dinero(alCuidador - comision)}</b></div>
        <div className="sl"><span className="mute">Reembolso a la familia</span><b>{dinero(reembolso)}</b></div>
        <div className="sl"><span className="mute">Comisión de la plataforma</span><b>{dinero(comision)}</b></div>
        <div className="sl tot"><span>Total retenido</span><span>{dinero(p.monto)}</span></div>
      </Confirmar>
    </Card>
  )
}

function Riesgo({ p }: { p: Pendiente }) {
  const puntaje = 81
  return (
    <Card hi>
      <Encabezado p={p} />
      <div className="split" style={{ alignItems: 'center' }}>
        <div className="ring" style={{ background: `conic-gradient(var(--danger) 0 ${puntaje}%,var(--sunken) ${puntaje}% 100%)` }}>
          <div><b style={{ color: 'var(--danger-text)' }}>{puntaje}</b><div className="sub">/100</div></div>
        </div>
        <div>
          {FACTORES_RIESGO.map(([i, l, v]) => (
            <div key={l} className="row" style={{ marginBottom: 12 }}>
              <span className="ti neu"><Icon name={i} /></span>
              <div className="grow"><div className="row between sub"><span>{l}</span><span>+{v}</span></div><Bar value={v * 3.6} color="var(--text-2)" /></div>
            </div>
          ))}
        </div>
      </div>
      <div className="lab" style={{ marginTop: 18 }}><Icon name="users" size="s" />Reservas</div>
      <IGrid min={240}>
        {RESERVAS.map((r) => (
          <div key={r.iniciales} className="tile static" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 0 }}>
            <Avatar iniciales={r.iniciales} size={38} />
            <div className="grow"><b style={{ fontSize: '.9375rem' }}>{r.nombre}</b><div className="sub">{r.km}</div></div>
            <Flag tone="ok" icon="bell">Avisado</Flag>
          </div>
        ))}
      </IGrid>
    </Card>
  )
}
