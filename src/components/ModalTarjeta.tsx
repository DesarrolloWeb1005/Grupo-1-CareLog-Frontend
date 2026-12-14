import { useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Button, Input, Modal, Note } from './ui'
import { registrarMetodoPago } from '../servicios/metodosPago'
import { formatearNumero, formatearVence, tokenizar, validarTarjeta } from '../lib/tarjeta'

interface Props {
  abierto: boolean
  onCerrar: () => void
  onGuardado: () => void
}

const VACIA = { titular: '', numero: '', vence: '', cvv: '' }

export function ModalTarjeta({ abierto, onCerrar, onGuardado }: Props) {
  const [tarjeta, setTarjeta] = useState(VACIA)
  const [predeterminada, setPredeterminada] = useState(true)
  const [error, setError] = useState('')
  const guardar = useMutation({
    mutationFn: () => registrarMetodoPago(tokenizar(tarjeta.numero), tarjeta.numero.replace(/\D/g, '').slice(-4), predeterminada),
    onSuccess: () => {
      limpiar()
      onGuardado()
    },
  })

  function limpiar() {
    setTarjeta(VACIA)
    setPredeterminada(true)
    setError('')
    guardar.reset()
  }

  const cambiar = (campo: keyof typeof VACIA, valor: string) => {
    setTarjeta(actual => ({ ...actual, [campo]: valor }))
    setError('')
  }

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (guardar.isPending) return
    const problema = tarjeta.titular.trim() ? validarTarjeta(tarjeta) : 'Escribe el nombre que aparece en la tarjeta.'
    setError(problema)
    if (!problema) guardar.mutate()
  }

  return (
    <Modal abierto={abierto} titulo="Agregar tarjeta" icono="wallet" onCerrar={() => {
      if (!guardar.isPending) { limpiar(); onCerrar() }
    }}>
      <form className="issue50-form" onSubmit={enviar} noValidate>
        <Note tone="warn" icon="alert">Modo de prueba: no se hace ningún cobro real. Usa 4242 4242 4242 4242, no una tarjeta tuya.</Note>
        <label>Nombre en la tarjeta
          <Input etiqueta="Nombre en la tarjeta" value={tarjeta.titular} autoComplete="cc-name" maxLength={80}
            onChange={e => cambiar('titular', e.target.value)} />
        </label>
        <label>Número de tarjeta
          <Input etiqueta="Número de tarjeta" placeholder="4242 4242 4242 4242" value={tarjeta.numero} inputMode="numeric"
            autoComplete="cc-number" onChange={e => cambiar('numero', formatearNumero(e.target.value))} />
        </label>
        <label>Vencimiento (MM/AA)
          <Input etiqueta="Vencimiento" placeholder="12/29" value={tarjeta.vence} inputMode="numeric"
            autoComplete="cc-exp" onChange={e => cambiar('vence', formatearVence(e.target.value))} />
        </label>
        <label>Código de seguridad (CVV)
          <Input etiqueta="Código de seguridad" placeholder="123" value={tarjeta.cvv} inputMode="numeric" type="password"
            autoComplete="cc-csc" onChange={e => cambiar('cvv', e.target.value.replace(/\D/g, '').slice(0, 4))} />
        </label>
        <label><input type="checkbox" checked={predeterminada} onChange={e => setPredeterminada(e.target.checked)} /> Usar por defecto</label>
        <Note icon="clock">
          Cómo se cobra: cuando un cuidador toma tu turno se <b>retiene</b> el total. Al terminar tienes 24 horas para disputarlo; después, con la nota de cuidado revisada, se <b>cobra</b> solo (90 % para el cuidador, 10 % de comisión). Cancelar con poca anticipación puede tener penalización.
        </Note>
        <p className="sub">Solo se guardan los últimos 4 dígitos. El número completo y el código no salen de tu navegador.</p>
        {error && <p role="alert">{error}</p>}
        {guardar.isError && <p role="alert">{guardar.error.message}</p>}
        <Button type="submit" variante="pri" cargando={guardar.isPending} disabled={guardar.isPending}>Guardar tarjeta</Button>
      </form>
    </Modal>
  )
}
