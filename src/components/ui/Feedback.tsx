import { createContext, useCallback, useContext, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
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
  const dialogo = useRef<HTMLDialogElement>(null)
  const id = useId()

  useLayoutEffect(() => {
    const elemento = dialogo.current
    if (!elemento || !abierto) return
    elemento.showModal()
    return () => elemento.close()
  }, [abierto])

  if (!abierto) return null
  return (
      <dialog ref={dialogo} className="imodal" aria-labelledby={id} aria-describedby={subtitulo ? `${id}-descripcion` : undefined}
        onCancel={e => { e.preventDefault(); onCerrar() }}
        onClick={e => {
          if (e.target !== e.currentTarget) return
          const { left, right, top, bottom } = e.currentTarget.getBoundingClientRect()
          if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) onCerrar()
        }}>
        <div className="ihead">
          <span className="ico bad">
            <Icon name={icono} />
          </span>
          <div className="grow">
            <b id={id}>{titulo}</b>
            {subtitulo && <div className="sub" id={`${id}-descripcion`}>{subtitulo}</div>}
          </div>
          <button type="button" className="iclose" onClick={onCerrar} aria-label="Cerrar">
            <Icon name="x" size="s" />
          </button>
        </div>
        {children}
      </dialog>
  )
}
