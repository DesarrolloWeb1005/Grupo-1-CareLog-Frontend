import { useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Button, Input, Modal, Note } from './ui'
import { dinero } from '../lib/pagos'
import { validarRetiro } from '../lib/retiros'
import { retirarSaldo } from '../servicios/operaciones'

/** Retiro del saldo. Se monta solo mientras está abierto: cada apertura es un intento nuevo. */
export function ModalRetiro({ disponible, onCerrar, onEnviado }: { disponible: number; onCerrar: () => void; onEnviado: (monto: number) => void }) {
  const [monto, setMonto] = useState(disponible.toFixed(2))
  const [cuenta, setCuenta] = useState('')
  const [problema, setProblema] = useState('')
  const [clave, setClave] = useState(() => crypto.randomUUID())
  const retiro = useMutation({ mutationFn: retirarSaldo, onSuccess: () => onEnviado(Number(monto)) })

  // Cambiar los datos es otro intento; reintentar sin cambios no retira dos veces.
  const cambiar = (poner: (v: string) => void) => (e: { target: { value: string } }) => {
    poner(e.target.value)
    setClave(crypto.randomUUID())
    setProblema('')
    retiro.reset()
  }

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (retiro.isPending) return
    const error = validarRetiro(Number(monto), disponible, cuenta)
    if (error) return setProblema(error)
    retiro.mutate({ MONTO: Number(monto), CUENTA: cuenta, CLAVE_INTENTO: clave })
  }

  const error = problema || retiro.error?.message
  return (
    <Modal abierto titulo="Retirar ganancias" subtitulo="Transferencia simulada" icono="wallet" onCerrar={() => { if (!retiro.isPending) onCerrar() }}>
      <form className="issue50-form" onSubmit={enviar}>
        <div className="sub">Disponible: <b>{dinero(disponible)}</b></div>
        <label className="issue50-campo">
          <span>Monto que deseas retirar</span>
          <Input etiqueta="Monto del retiro" type="number" min={0.01} max={disponible} step="0.01" value={monto} onChange={cambiar(setMonto)} />
        </label>
        <label className="issue50-campo">
          <span>Número de cuenta destino</span>
          <Input etiqueta="Cuenta bancaria destino" inputMode="numeric" autoComplete="off" placeholder="Ej.: 123456789012" value={cuenta} maxLength={25} onChange={cambiar(setCuenta)} />
        </label>
        <Note tone="warn" icon="alert">Es una demostración: queda registrado, pero no se transfiere dinero real. Solo se guardan los últimos 4 dígitos.</Note>
        {error && <Note tone="bad" icon="alert">{error}</Note>}
        <div className="iact">
          <Button disabled={retiro.isPending} onClick={onCerrar}>Cancelar</Button>
          <Button type="submit" variante="pri" icon="upload" cargando={retiro.isPending} disabled={retiro.isPending}>Retirar</Button>
        </div>
      </form>
    </Modal>
  )
}
