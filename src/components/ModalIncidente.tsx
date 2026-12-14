import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Button, Flag, Icon, Modal, Switch, Textarea } from './ui'
import { reportarIncidente, TIPOS_INCIDENTE, type Gravedad } from '../servicios/operaciones'

const GRAVEDADES: [Gravedad, string, 'neu' | 'warn' | 'bad'][] = [['BAJA', 'Bajo', 'neu'], ['MEDIA', 'Medio', 'warn'], ['ALTA', 'Alto', 'bad']]

/** Reportar incidente durante el turno. Se monta solo mientras está abierto. */
export function ModalIncidente({ turnoId, turno, onCerrar }: { turnoId: string; turno: string; onCerrar: () => void }) {
  const [tipo, setTipo] = useState<string | null>(null)
  const [gravedad, setGravedad] = useState<Gravedad>('MEDIA')
  const [nota, setNota] = useState('')
  const [familia, setFamilia] = useState(true)
  const [clave] = useState(() => crypto.randomUUID())
  const envio = useMutation({ mutationFn: reportarIncidente })
  const alto = gravedad === 'ALTA'

  return (
    <Modal abierto titulo="Reportar incidente" subtitulo={turno} onCerrar={() => { if (!envio.isPending) onCerrar() }}>
      {envio.isSuccess ? (
        <div className="idone">
          <span className={`okc ${alto ? 'bad' : ''}`}><Icon name="check" size="xl" /></span>
          <b>Incidente enviado</b>
          <div className="ichips">
            <Flag tone="ok" icon="shield">Agencia avisada</Flag>
            {(familia || alto) && <Flag tone="ok" icon="users">Familia avisada</Flag>}
          </div>
          <Button variante="pri" block onClick={onCerrar}>Listo</Button>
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
              <a className="btn sm dsolid" href="tel:911" style={{ textDecoration: 'none' }}>Llamar</a>
            </div>
          )}
          <div className="ilab"><Icon name="pen" size="s" />Qué pasó</div>
          <Textarea etiqueta="Descripción del incidente" rows={3} maxLength={500} value={nota} onChange={e => setNota(e.target.value)} placeholder="Ej.: resbaló al levantarse, no se golpeó la cabeza" />
          <div className="irow">
            <span className="grow"><Icon name="users" size="s" />Avisar a la familia</span>
            {alto ? <Flag tone="bad" icon="lock">Siempre</Flag> : <Switch activo={familia} onChange={setFamilia} etiqueta="Avisar a la familia" />}
          </div>
          {envio.error && <p role="alert">{envio.error.message}</p>}
          <div className="iact">
            <Button disabled={envio.isPending} onClick={onCerrar}>Cancelar</Button>
            <Button variante="dsolid" icon="send" cargando={envio.isPending} disabled={!tipo || !nota.trim() || envio.isPending}
              onClick={() => envio.mutate({ ID_TURNO: turnoId, TIPO: tipo!, GRAVEDAD: gravedad, NOTA: nota.trim(), AVISAR_FAMILIA: familia || alto, CLAVE_INTENTO: clave })}>Enviar</Button>
          </div>
          {(!tipo || !nota.trim()) && <div className="sub" style={{ textAlign: 'center', marginTop: 6 }}>Elige el tipo y describe lo que pasó</div>}
        </>
      )}
    </Modal>
  )
}
