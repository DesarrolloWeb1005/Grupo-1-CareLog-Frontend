import { useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Button, Card, Input, Section } from '../../components/ui'
import { ErrorApi } from '../../lib/errores'

const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i

export function AccionPorId({ titulo, ayuda, campo, icono, ejecutar }: {
  titulo: string
  ayuda: string
  campo: string
  icono: string
  ejecutar: (id: string) => Promise<string>
}) {
  const [id, setId] = useState('')
  const [errorId, setErrorId] = useState('')
  const accion = useMutation({ mutationFn: ejecutar })
  const error = accion.error
  const procesado = accion.isSuccess && accion.variables === id.trim().toLowerCase()

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const valor = id.trim().toLowerCase()
    if (!uuid.test(valor)) {
      setErrorId('Pega un ID válido.')
      return
    }
    if (!accion.isPending && !procesado) accion.mutate(valor)
  }

  return (
    <Section title={titulo} icon={icono}>
      <Card>
        <form className="issue50-form" onSubmit={enviar}>
          <p className="sub">{ayuda}</p>
          <Input etiqueta={campo} value={id} required maxLength={36} disabled={accion.isPending} onChange={e => {
            setId(e.target.value)
            setErrorId('')
            accion.reset()
          }} />
          {errorId && <p role="alert">{errorId}</p>}
          {error && <p role="alert">{error.message}{error instanceof ErrorApi && error.status === 409 && ' Confirma el estado antes de volver a intentarlo.'}</p>}
          <Button type="submit" variante="pri" icon={icono} cargando={accion.isPending} disabled={accion.isPending || procesado}>{titulo}</Button>
          {accion.isSuccess && <p role="status">{accion.data}</p>}
        </form>
      </Card>
    </Section>
  )
}
