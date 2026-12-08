import type { ReactNode } from 'react'
import { Button } from './Controls'
import { Modal } from './Feedback'

/** Confirmación antes de enviar una acción que mueve dinero. */
export function Confirmar({
  abierto,
  titulo,
  subtitulo,
  icono = 'alert',
  textoConfirmar,
  cargando,
  onConfirmar,
  onCerrar,
  children,
}: {
  abierto: boolean
  titulo: string
  subtitulo?: string
  icono?: string
  textoConfirmar: string
  cargando?: boolean
  onConfirmar: () => void
  onCerrar: () => void
  children: ReactNode
}) {
  return (
    <Modal abierto={abierto} titulo={titulo} subtitulo={subtitulo} icono={icono} onCerrar={onCerrar}>
      <div style={{ margin: '14px 0' }}>{children}</div>
      <div className="iact">
        <Button onClick={onCerrar}>Volver</Button>
        <Button variante="pri" icon="check" cargando={cargando} onClick={onConfirmar}>{textoConfirmar}</Button>
      </div>
    </Modal>
  )
}
