import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Button, Chip, Label, Modal } from '../../components/ui'
import { agregarPersona, listarPersonas, quitarPersona, type Persona } from '../../servicios/personas'
import { useFamiliaQuery } from './useFamiliaQuery'

const PARENTESCOS = ['Mamá', 'Papá', 'Abuela', 'Abuelo', 'Hijo o hija', 'Otro']
const VACIO = { NOMBRE: '', PARENTESCO: 'Mamá', NOTAS: '', REQUIERE_MEDICACION: false }

/** Para quién es el turno: la persona del perfil o un familiar agregado. */
export function ParaQuien({ titular, elegida, onElegir }: {
  titular: string
  elegida: string | null
  onElegir: (persona: Persona | null) => void
}) {
  const personas = useFamiliaQuery('personas', listarPersonas)
  const [abierto, setAbierto] = useState(false)
  const [form, setForm] = useState(VACIO)
  const alta = useMutation({
    mutationFn: agregarPersona,
    onSuccess: persona => { personas.recargar(); onElegir(persona); setForm(VACIO); setAbierto(false) },
  })
  const baja = useMutation({ mutationFn: quitarPersona, onSuccess: () => { personas.recargar(); onElegir(null) } })
  const actual = personas.datos?.find(p => p.ID_PERSONA === elegida)

  return (
    <div>
      <Label icon="user">Para quién</Label>
      <div className="chips">
        <Chip activo={!elegida} onClick={() => onElegir(null)}>{titular}</Chip>
        {personas.datos?.map(p => (
          <Chip key={p.ID_PERSONA} activo={p.ID_PERSONA === elegida} onClick={() => onElegir(p)}>{p.NOMBRE} · {p.PARENTESCO}</Chip>
        ))}
      </div>
      <div className="row" style={{ marginTop: 10, flexWrap: 'wrap' }}>
        <Button sm icon="plus" onClick={() => { alta.reset(); setAbierto(true) }}>Agregar persona</Button>
        {actual && <Button sm variante="ghost" cargando={baja.isPending} onClick={() => baja.mutate(actual.ID_PERSONA)}>Quitar a {actual.NOMBRE}</Button>}
      </div>
      {actual?.NOTAS && <p className="sub">{actual.NOTAS}</p>}
      {personas.error && <p role="alert">{personas.error}</p>}
      {baja.error && <p role="alert">{baja.error.message}</p>}

      <Modal abierto={abierto} titulo="Agregar persona" subtitulo="Familiar que necesita cuidado" icono="user" onCerrar={() => setAbierto(false)}>
        <form style={{ display: 'grid', gap: 12, marginTop: 16 }} onSubmit={e => {
          e.preventDefault()
          alta.mutate({ ...form, NOTAS: form.NOTAS.trim() || undefined })
        }}>
          <label>Nombre completo
            <input className="issue49-hora" style={{ width: '100%' }} required maxLength={80} value={form.NOMBRE}
              onChange={e => setForm({ ...form, NOMBRE: e.target.value })} />
          </label>
          <div className="chips" role="group" aria-label="Parentesco">
            {PARENTESCOS.map(x => <Chip key={x} activo={form.PARENTESCO === x} onClick={() => setForm({ ...form, PARENTESCO: x })}>{x}</Chip>)}
          </div>
          <label>Notas (opcional)
            <input className="issue49-hora" style={{ width: '100%' }} maxLength={150} value={form.NOTAS} placeholder="Ej.: usa andadera"
              onChange={e => setForm({ ...form, NOTAS: e.target.value })} />
          </label>
          <label className="issue49-check">
            <input type="checkbox" checked={form.REQUIERE_MEDICACION} onChange={e => setForm({ ...form, REQUIERE_MEDICACION: e.target.checked })} />
            Toma medicamentos durante el turno
          </label>
          {alta.error && <p role="alert">{alta.error.message}</p>}
          <Button type="submit" variante="pri" icon="check" cargando={alta.isPending} disabled={!form.NOMBRE.trim() || alta.isPending}>Guardar persona</Button>
        </form>
      </Modal>
    </div>
  )
}
