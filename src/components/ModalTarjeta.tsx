import { useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Button, Input, Modal } from './ui'
import { registrarMetodoPago } from '../servicios/metodosPago'

interface Props {
  abierto: boolean
  onCerrar: () => void
  onGuardado: () => void
}

export function ModalTarjeta({ abierto, onCerrar, onGuardado }: Props) {
  const [token, setToken] = useState('')
  const [ultimos4, setUltimos4] = useState('')
  const [predeterminada, setPredeterminada] = useState(true)
  const [error, setError] = useState('')
  const guardar = useMutation({
    mutationFn: () => registrarMetodoPago(token.trim(), ultimos4, predeterminada),
    onSuccess: () => {
      limpiar()
      onGuardado()
    },
  })

  function limpiar() {
    setToken('')
    setUltimos4('')
    setPredeterminada(true)
    setError('')
    guardar.reset()
  }

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (guardar.isPending) return
    if (!/^[A-Za-z0-9_-]{6,100}$/.test(token.trim()) || /^\d{12,19}$/.test(token.trim())) {
      setError('Ingresa un token válido del proveedor de pagos.')
      return
    }
    setError('')
    guardar.mutate()
  }

  return (
    <Modal abierto={abierto} titulo="Agregar método de pago" icono="wallet" onCerrar={() => {
      if (!guardar.isPending) { limpiar(); onCerrar() }
    }}>
      <form className="issue50-form" onSubmit={enviar}>
        <label>Token del proveedor
          <Input etiqueta="Token del proveedor" placeholder="tok_test_visa" value={token}
            onChange={e => setToken(e.target.value)} error={error} autoComplete="off" maxLength={100} />
        </label>
        <label>Últimos cuatro dígitos (opcional)
          <Input etiqueta="Últimos cuatro dígitos" placeholder="4242" value={ultimos4}
            inputMode="numeric" onChange={e => setUltimos4(e.target.value.replace(/\D/g, '').slice(0, 4))}
            pattern="[0-9]{4}" />
        </label>
        <label><input type="checkbox" checked={predeterminada} onChange={e => setPredeterminada(e.target.checked)} /> Usar por defecto</label>
        {guardar.isError && <p role="alert">{guardar.error.message}</p>}
        <Button type="submit" variante="pri" cargando={guardar.isPending} disabled={guardar.isPending}>Guardar método</Button>
      </form>
    </Modal>
  )
}
