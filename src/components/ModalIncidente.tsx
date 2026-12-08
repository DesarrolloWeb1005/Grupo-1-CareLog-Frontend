import { useState } from 'react'
import { Button, Flag, Icon, Modal, Switch, Textarea, useToast } from './ui'
import { reportarIncidente, type Incidente } from '../servicios/turnoEnCurso'
import { TIPOS_INCIDENTE } from '../mocks/cuenta'
import { useDictado } from '../lib/useDictado'

const GRAVEDADES: ['LOW' | 'MEDIUM' | 'HIGH', string, 'neu' | 'warn' | 'bad'][] = [['LOW', 'Bajo', 'neu'], ['MEDIUM', 'Medio', 'warn'], ['HIGH', 'Alto', 'bad']]

/** Reportar incidente durante el turno. Steve (S4): sin endpoint todavía; `reportarIncidente` está simulado. */
export function ModalIncidente({ abierto, onCerrar, turno }: { abierto: boolean; onCerrar: () => void; turno: string }) {
  const toast = useToast()
  const [tipo, setTipo] = useState<string | null>(null)
  const [gravedad, setGravedad] = useState<Incidente['gravedad']>('MEDIUM')
  const [nota, setNota] = useState('')
  const [foto, setFoto] = useState(false)
  const [familia, setFamilia] = useState(true)
  const [enviado, setEnviado] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const dictado = useDictado((t) => setNota((n) => (n ? `${n} ${t}` : t)))

  const alto = gravedad === 'HIGH'
  const tipoActual = TIPOS_INCIDENTE.find((t) => t[0] === tipo)

  const cerrar = () => {
    onCerrar()
    setTimeout(() => { setTipo(null); setGravedad('MEDIUM'); setNota(''); setFoto(false); setFamilia(true); setEnviado(false) }, 250)
  }
  const enviar = async () => {
    if (!tipo) return
    setEnviando(true)
    await reportarIncidente({ tipo, gravedad, nota, foto, avisarFamilia: familia || alto })
    setEnviando(false)
    setEnviado(true)
  }
  const dictar = () => {
    if (!dictado.soportado) return toast('Tu navegador no permite dictar. Escribe la nota.', 'mic')
    dictado.grabando ? dictado.detener() : dictado.iniciar()
  }

  return (
    <Modal abierto={abierto} titulo="Reportar incidente" subtitulo={`Sra. Davis · ${turno}`} onCerrar={cerrar}>
      {enviado ? (
        <div className="idone">
          <span className={`okc ${alto ? 'bad' : ''}`}><Icon name="check" size="xl" /></span>
          <b>Incidente enviado</b>
          <div className="ichips">
            <Flag tone="ok" icon="shield">Agencia avisada</Flag>
            {(familia || alto) && <Flag tone="ok" icon="users">Familia avisada</Flag>}
            <Flag tone={alto ? 'bad' : gravedad === 'MEDIUM' ? 'warn' : 'neu'} icon={tipoActual?.[1] ?? 'alert'}>{tipoActual?.[2]} · {GRAVEDADES.find((g) => g[0] === gravedad)![1]}</Flag>
          </div>
          <p className="sub">Queda en el registro del turno y la agencia lo revisa.</p>
          <Button variante="pri" block onClick={cerrar}>Listo</Button>
        </div>
      ) : (
        <>
          <div className="ilab"><Icon name="list" size="s" />Tipo</div>
          <div className="itypes">
            {TIPOS_INCIDENTE.map(([k, icono, etiqueta]) => (
              <button key={k} type="button" className={`itype ${tipo === k ? 'on' : ''}`} aria-pressed={tipo === k} onClick={() => setTipo(k)}>
                <Icon name={icono} size="l" /><span>{etiqueta}</span>
              </button>
            ))}
          </div>
          <div className="ilab"><Icon name="gauge" size="s" />Gravedad</div>
          <div className="isev">
            {GRAVEDADES.map(([k, etiqueta, tono]) => (
              <button key={k} type="button" className={`${tono} ${gravedad === k ? 'on' : ''}`} aria-pressed={gravedad === k} onClick={() => setGravedad(k)}>{etiqueta}</button>
            ))}
          </div>
          {alto && (
            <div className="note bad" style={{ marginTop: 12, alignItems: 'center' }}>
              <Icon name="phone" size="s" /><span className="grow">¿Hay riesgo de vida? Llama primero al 911.</span>
              <a className="btn sm dsolid" href="tel:911" style={{ textDecoration: "none" }}>Llamar</a>
            </div>
          )}
          <div className="ilab"><Icon name="pen" size="s" />Qué pasó</div>
          <Textarea etiqueta="Descripción del incidente" rows={3} value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Ej.: resbaló al levantarse, no se golpeó la cabeza" />
          <div className="row" style={{ gap: 8, marginTop: 8 }}>
            <Button sm variante={foto ? 'pri' : undefined} icon={foto ? 'check' : 'camera'} onClick={() => setFoto((v) => !v)}>{foto ? '1 foto' : 'Foto'}</Button>
            <Button sm icon={dictado.grabando ? 'x' : 'mic'} onClick={dictar}>{dictado.grabando ? 'Detener' : 'Dictar'}</Button>
          </div>
          <div className="irow">
            <span className="grow"><Icon name="users" size="s" />Avisar a la familia</span>
            {alto ? <Flag tone="bad" icon="lock">Siempre</Flag> : <Switch activo={familia} onChange={setFamilia} etiqueta="Avisar a la familia" />}
          </div>
          <div className="irow"><span className="grow"><Icon name="shield" size="s" />Avisar a la agencia</span><Flag tone="ok" icon="check">Siempre</Flag></div>
          <div className="iact">
            <Button onClick={cerrar}>Cancelar</Button>
            <Button variante="dsolid" icon="send" cargando={enviando} disabled={!tipo} onClick={enviar}>Enviar</Button>
          </div>
          {!tipo && <div className="sub" style={{ textAlign: 'center', marginTop: 6 }}>Elige el tipo de incidente</div>}
        </>
      )}
    </Modal>
  )
}
