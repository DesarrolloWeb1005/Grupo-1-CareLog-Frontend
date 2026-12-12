import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { Button, Card, Chip, Icon, Label, Note, NumberStepper, PageHeader, Tabs, useToast } from '../../components/ui'
import { Categorias } from './componentes'
import { crearTurno, publicarTurno } from '../../servicios/turnos'
import { calcularPago, dinero } from '../../lib/pagos'
import { CATEGORIAS, CERTIFICACIONES, TARIFA_POR_TIPO, TAREAS } from '../../mocks/turnos'

const DIAS: [string, string][] = [['mar', '8'], ['mié', '9'], ['jue', '10'], ['vie', '11'], ['sáb', '12'], ['dom', '13'], ['lun', '14']]
const HORAS = ['07:00', '09:00', '14:00', '21:00']
const URGENCIAS: [number, string][] = [[0, 'Normal'], [100, `48 h · +${dinero(100)}`], [250, `12 h · +${dinero(250)}`],]

/** Asistente de 3 pasos. `Steve (S2)`: `crearTurno` / `publicarTurno` en servicios/turnos.ts pasan a `POST /shifts` y `PUT /shifts`. */
export function NuevoTurno() {
  const navegar = useNavigate()
  const toast = useToast()
  const { state } = useLocation() as { state: { tipo?: string } | null }

  const [para, setPara] = useState('Mamá')
  const [tipo, setTipo] = useState(state?.tipo ?? 'Adulto mayor')
  const [dia, setDia] = useState(6)
  const [hora, setHora] = useState('09:00')
  const [horas, setHoras] = useState(4)
  const [tareas, setTareas] = useState<Record<string, boolean>>({ bath: true, food: true, pill: true, walk: true })
  const [certs, setCerts] = useState<Record<string, boolean>>({ 'RCP / BLS': true, Medicamentos: true, Traslado: false })
  const [bono, setBono] = useState(0)
  const [ocupado, setOcupado] = useState(false)

  const pago = calcularPago({ tarifa: TARIFA_POR_TIPO[tipo], horas, bono })
  const hayCert = Object.values(certs).some(Boolean)
  const hayTarea = Object.values(tareas).some(Boolean)
  const puedePublicar = hayCert && hayTarea

  const datos = () => ({
    tipo, icono: CATEGORIAS.find((c) => c[0] === tipo)![1], para,
    diaSemana: DIAS[dia][0], dia: DIAS[dia][1], mes: 'dic', inicio: hora, horas,
    tarifa: TARIFA_POR_TIPO[tipo], bono,
  })

  const guardar = async () => {
    setOcupado(true)
    await crearTurno(datos())
    setOcupado(false)
    toast('Borrador guardado', 'pen')
    navegar('/familia/turnos')
  }
  const publicar = async () => {
    setOcupado(true)
    const t = await crearTurno(datos())
    await publicarTurno(t.id)
    setOcupado(false)
    toast('Turno publicado', 'send')
    navegar('/familia/turnos')
  }

  const chequeos: [boolean, string][] = [[true, 'pin'], [hayCert, 'award'], [hayTarea, 'list'], [true, 'wallet']]

  return (
    <>
      <PageHeader title="Nuevo turno" />

      <Card className="step">
        <div className="stepn">1</div>
        <div className="grow split">
          <div>
            <Label icon="user">Para quién</Label>
            <Tabs valor={para} onChange={setPara} opciones={[{ valor: 'Mamá', etiqueta: 'Mamá', icon: 'user' }, { valor: 'Papá', etiqueta: 'Papá', icon: 'user' }]} />
          </div>
          <div>
            <Label icon="heart">Tipo de cuidado</Label>
            <Categorias pequeno valor={tipo} onElegir={setTipo} />
          </div>
        </div>
      </Card>

      <Card className="step">
        <div className="stepn">2</div>
        <div className="grow">
          <Label icon="cal">Diciembre</Label>
          <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
            {DIAS.map(([s, d], i) => (
              <button key={d} type="button" className="day" aria-pressed={dia === i} onClick={() => setDia(i)}>
                <small>{s}</small>
                <b>{d}</b>
              </button>
            ))}
          </div>
          <div className="split" style={{ marginTop: 20 }}>
            <div>
              <Label icon="clock">Hora</Label>
              <div className="chips">{HORAS.map((h) => <Chip key={h} activo={hora === h} onClick={() => setHora(h)}>{h}</Chip>)}</div>
            </div>
            <div>
              <Label icon="clock">Duración</Label>
              <NumberStepper valor={horas} onChange={setHoras} max={12} sufijo=" h" etiqueta="Duración en horas" />
            </div>
          </div>
        </div>
      </Card>

      <Card className="step">
        <div className="stepn">3</div>
        <div className="grow">
          <Label icon="list">Tareas</Label>
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            {Object.entries(TAREAS).map(([k, [icono, etiqueta]]) => (
              <button key={k} type="button" className={`btnv ${tareas[k] ? 'on' : ''}`} aria-pressed={tareas[k]} onClick={() => setTareas((t) => ({ ...t, [k]: !t[k] }))}>
                <Icon name={icono} size="l" />
                {etiqueta}
              </button>
            ))}
          </div>
          {tareas.pill && <div style={{ marginTop: 12 }}><Note tone="warn" icon="pill">Medicina obligatoria: sin registro, el pago se retiene.</Note></div>}
          <div className="split" style={{ marginTop: 20 }}>
            <div>
              <Label icon="award">Certificaciones</Label>
              <div className="chips">
                {CERTIFICACIONES.map((c) => (
                  <Chip key={c} activo={certs[c]} icon={certs[c] ? 'check' : undefined} onClick={() => setCerts((x) => ({ ...x, [c]: !x[c] }))}>{c}</Chip>
                ))}
              </div>
            </div>
            <div>
              <Label icon="bolt">Urgencia</Label>
              <div className="chips">{URGENCIAS.map(([v, l]) => <Chip key={v} activo={bono === v} onClick={() => setBono(v)}>{l}</Chip>)}</div>
            </div>
          </div>
        </div>
      </Card>

      <div className="sumbar">
        <div className="row" style={{ gap: 14 }}>
          <span className="ti ok"><Icon name="lock" size="l" /></span>
          <div>
            <div className="sub">Se retiene al asignarse</div>
            <b style={{ fontSize: '1.5rem' }}>{dinero(pago.bruto)}</b>
          </div>
        </div>
        <div className="row sub" style={{ gap: 14 }}>
          {chequeos.map(([ok, icono]) => (
            <span key={icono} className="row" style={{ gap: 4 }} title={ok ? 'Listo' : 'Falta'}>
              <span className={`ti ${ok ? 'ok' : 'bad'}`}><Icon name={ok ? 'check' : 'x'} size="s" /></span>
              <Icon name={icono} size="s" />
            </span>
          ))}
        </div>
        <div className="row">
          <Button variante="ghost" onClick={guardar} disabled={ocupado}>Guardar</Button>
          <Button variante="pri" icon="send" cargando={ocupado} disabled={!puedePublicar} onClick={publicar}>Publicar</Button>
        </div>
      </div>
    </>
  )
}
