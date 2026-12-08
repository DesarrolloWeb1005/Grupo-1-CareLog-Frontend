import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from './Icon'

/* ---------- Toast ---------- */
type MostrarToast = (mensaje: string, icono?: string) => void
const ToastContext = createContext<MostrarToast>(() => {})
export const useToast = () => useContext(ToastContext)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ mensaje: string; icono: string } | null>(null)
  const timer = useRef<number | undefined>(undefined)

  const mostrar = useCallback<MostrarToast>((mensaje, icono = 'check') => {
    setToast({ mensaje, icono })
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToast(null), 2600)
  }, [])

  return (
    <ToastContext.Provider value={mostrar}>
      {children}
      <div id="toast" role="status" style={{ display: toast ? 'flex' : 'none' }}>
        {toast && (
          <>
            <Icon name={toast.icono} size="s" />
            {toast.mensaje}
          </>
        )}
      </div>
    </ToastContext.Provider>
  )
}

/* ---------- Modal ---------- */
export function Modal({
  abierto,
  titulo,
  subtitulo,
  icono = 'alert',
  onCerrar,
  children,
}: {
  abierto: boolean
  titulo: string
  subtitulo?: string
  icono?: string
  onCerrar: () => void
  children: ReactNode
}) {
  useEffect(() => {
    if (!abierto) return
    const alTeclear = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar()
    document.addEventListener('keydown', alTeclear)
    return () => document.removeEventListener('keydown', alTeclear)
  }, [abierto, onCerrar])

  if (!abierto) return null
  return (
    <>
      <div className="iscrim" onClick={onCerrar} />
      <div className="imodal" role="dialog" aria-modal="true" aria-label={titulo}>
        <div className="ihead">
          <span className="ico bad">
            <Icon name={icono} />
          </span>
          <div className="grow">
            <b>{titulo}</b>
            {subtitulo && <div className="sub">{subtitulo}</div>}
          </div>
          <button type="button" className="iclose" onClick={onCerrar} aria-label="Cerrar">
            <Icon name="x" size="s" />
          </button>
        </div>
        {children}
      </div>
    </>
  )
}
