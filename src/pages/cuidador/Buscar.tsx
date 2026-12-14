import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button, Card, Input, PageHeader } from '../../components/ui'
import { useSesion } from '../../context/SesionContext'
import { mensajeReclamo } from '../../lib/errores'
import { ubicacionActual } from '../../lib/ubicacion'
import { exigirSesionVigente } from '../../servicios/api'
import { reclamarTurno } from '../../servicios/cuidador'
import { esIdTurno } from '../../servicios/turnosCuidador'

export function Buscar() {
  const navegar = useNavigate()
  const cliente = useQueryClient()
  const { sesion } = useSesion()
  const [idTurno, setIdTurno] = useState('')
  const reclamar = useMutation({
    mutationFn: async (id: string) => {
      const ubicacion = await ubicacionActual()
      exigirSesionVigente(sesion)
      return reclamarTurno(id, ubicacion)
    },
    onSuccess: () => {
      void cliente.invalidateQueries({ queryKey: ['agenda-cuidador', sesion?.usuario.id] })
      navegar('/cuidador/agenda')
    },
  })

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const id = idTurno.trim()
    if (!reclamar.isPending && esIdTurno(id)) reclamar.mutate(id)
  }

  return (
    <>
      <PageHeader title="Tomar turno" />
      <Card>
        <form className="issue50-form" onSubmit={enviar}>
          <p>Pide a la familia el ID del turno publicado y permite el acceso a tu ubicación.</p>
          <Input etiqueta="ID del turno publicado" value={idTurno} disabled={reclamar.isPending} onChange={e => setIdTurno(e.target.value)} />
          {reclamar.error && <p role="alert">{mensajeReclamo(reclamar.error)}</p>}
          <Button type="submit" variante="pri" cargando={reclamar.isPending} disabled={reclamar.isPending || !esIdTurno(idTurno.trim())}>Tomar turno</Button>
        </form>
      </Card>
    </>
  )
}
