import { useEffect, useRef, useState } from 'react'
import { Button, Card, Icon } from '../ui'
import { NOTIFICACIONES, type Notificacion } from '../../mocks/notificaciones'

/** Campana con punto rojo y panel de avisos. Steve (S1): `GET /notifications` y `PUT /notifications/:id/read`. */
export function CampanaAvisos() {
  const [abierta, setAbierta] = useState(false)
  const [avisos, setAvisos] = useState<Notificacion[]>(NOTIFICACIONES)
  const raiz = useRef<HTMLDivElement>(null)
  const sinLeer = avisos.filter((a) => !a.leida).length

  useEffect(() => {
    if (!abierta) return
    const fuera = (e: MouseEvent) => !raiz.current?.contains(e.target as Node) && setAbierta(false)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setAbierta(false)
    document.addEventListener('mousedown', fuera)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', fuera)
      document.removeEventListener('keydown', esc)
    }
  }, [abierta])

  const marcar = (id: string) => setAvisos((l) => l.map((a) => (a.id === id ? { ...a, leida: true } : a)))
  const marcarTodas = () => setAvisos((l) => l.map((a) => ({ ...a, leida: true })))

  return (
    <div ref={raiz} style={{ position: 'relative' }}>
      <button
        type="button"
        className="ib"
        aria-label={sinLeer ? `Avisos: ${sinLeer} sin leer` : 'Avisos'}
        aria-expanded={abierta}
        onClick={() => setAbierta((v) => !v)}
      >
        <Icon name="bell" />
        {sinLeer > 0 && <span className="dt" />}
      </button>

      {abierta && (
        <Card hi style={{ position: 'absolute', right: 0, top: 48, width: 340, zIndex: 20, padding: 14 }}>
          <div className="row between" style={{ marginBottom: 6 }}>
            <b>Avisos</b>
            <Button variante="ghost" sm disabled={!sinLeer} onClick={marcarTodas}>
              Marcar todos
            </Button>
          </div>
          {avisos.length === 0 && <div className="sub" style={{ padding: 12 }}>No tienes avisos.</div>}
          {avisos.map((a) => (
            <div key={a.id} className="li click" onClick={() => marcar(a.id)} style={{ opacity: a.leida ? 0.6 : 1 }}>
              <span className={`ti ${a.leida ? 'neu' : 'ok'}`} style={{ width: 30, display: 'grid', placeItems: 'center' }}>
                <Icon name={a.icono} size="l" />
              </span>
              <div className="grow">
                <b style={{ fontSize: '.9rem' }}>{a.titulo}</b>
                <div className="sub">{a.detalle}</div>
              </div>
              <span className="sub">{a.hace}</span>
            </div>
          ))}
        </Card>
      )}
    </div>
  )
}
