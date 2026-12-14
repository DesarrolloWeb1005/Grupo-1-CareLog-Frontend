import { useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Button, Card, Input, PageHeader, Textarea } from '../../components/ui'
import { abrirDisputaCuidador } from '../../servicios/turnoEnCurso'
import { esIdTurno } from '../../servicios/turnosCuidador'

const MOTIVOS = ['Registro rechazado', 'Pago incorrecto', 'Cancelación del turno', 'Otro']

export function Ganancias() {
  const [idTurno, setIdTurno] = useState('')
  const [motivo, setMotivo] = useState(MOTIVOS[0])
  const [detalle, setDetalle] = useState('')
  const disputa = useMutation({
    mutationFn: () => abrirDisputaCuidador(idTurno.trim(), motivo, detalle),
    onSuccess: () => setDetalle(''),
  })
  const limite = 150 - motivo.length - 2
  const habilitado = esIdTurno(idTurno.trim()) && Boolean(detalle.trim()) && detalle.trim().length <= limite

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (habilitado && !disputa.isPending) disputa.mutate()
  }

  return (
    <>
      <PageHeader title="Disputas" />
      <Card>
        <form className="issue50-form" onSubmit={enviar}>
          <p>Ingresa el ID de un turno en el que participaste.</p>
          <Input etiqueta="ID del turno" value={idTurno} disabled={disputa.isPending} onChange={e => setIdTurno(e.target.value)} />
          <label>Motivo <select value={motivo} disabled={disputa.isPending} onChange={e => setMotivo(e.target.value)}>
            {MOTIVOS.map(opcion => <option key={opcion}>{opcion}</option>)}
          </select></label>
          <Textarea etiqueta="Descripción" required rows={4} maxLength={limite} disabled={disputa.isPending}
            value={detalle} onChange={e => setDetalle(e.target.value)} />
          {disputa.error && <p role="alert">{disputa.error.message}</p>}
          {disputa.data && <p role="status">Disputa abierta · ID <code>{disputa.data.ID_DISPUTA}</code></p>}
          <Button type="submit" variante="pri" cargando={disputa.isPending} disabled={disputa.isPending || !habilitado}>Abrir disputa</Button>
        </form>
      </Card>
    </>
  )
}
