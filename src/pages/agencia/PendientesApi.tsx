import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button, Card, Estado, Input, Section, Textarea, useToast } from '../../components/ui'
import { ErrorApi } from '../../lib/errores'
import { resolverDisputa, revisarRegistro, useBandejaAgencia, type PendienteApi, type Revision } from '../../servicios/pendientesApi'
import { obtenerSesion } from '../../servicios/sesion'

const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i
const etiqueta = { registro: 'Registro de cuidado', disputa: 'Disputa' }

export function PendientesApi() {
  const { pendientes, clave } = useBandejaAgencia()
  const cache = useQueryClient()
  const [tipo, setTipo] = useState<PendienteApi['tipo']>('registro')
  const [id, setId] = useState('')
  const [actual, setActual] = useState<PendienteApi | null>(null)
  const [error, setError] = useState('')

  const quitar = (item: PendienteApi) => {
    cache.setQueryData<PendienteApi[]>(clave, anteriores =>
      (anteriores ?? []).filter(p => p.tipo !== item.tipo || p.id !== item.id))
    setActual(null)
  }

  function agregar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const valor = id.trim().toLowerCase()
    if (!uuid.test(valor)) {
      setError('Pega un ID válido.')
      return
    }
    const item = { tipo, id: valor }
    cache.setQueryData<PendienteApi[]>(clave, anteriores => {
      const lista = anteriores ?? []
      return lista.some(p => p.tipo === tipo && p.id === valor) ? lista : [...lista, item]
    })
    setActual(item)
    setId('')
    setError('')
  }

  return (
    <Section title="Bandeja de revisión" icon="inbox">
      <Card>
        <form className="issue50-form" onSubmit={agregar}>
          <label>Tipo de pendiente <select value={tipo} disabled={!!actual} onChange={e => { setTipo(e.target.value === 'disputa' ? 'disputa' : 'registro'); setError('') }}>
            <option value="registro">Registro de cuidado</option>
            <option value="disputa">Disputa</option>
          </select></label>
          <p className="sub">{tipo === 'registro' ? 'Usa registroId de la respuesta al cerrar la visita.' : 'Usa ID_DISPUTA de la respuesta al abrir la disputa.'} La bandeja se conserva mientras navegas en esta sesión.</p>
          <Input etiqueta="ID del pendiente" value={id} maxLength={36} disabled={!!actual} required onChange={e => { setId(e.target.value); setError('') }} />
          {error && <p role="alert">{error}</p>}
          <Button type="submit" disabled={!!actual}>Agregar a la bandeja</Button>
        </form>
      </Card>
      {pendientes.length === 0 && <Estado tipo="vacio" titulo="Aún no hay pendientes agregados" />}
      {pendientes.map(item => (
        <Card key={`${item.tipo}-${item.id}`}>
          <p><b>{etiqueta[item.tipo]}</b> · <code>{item.id}</code></p>
          {actual?.tipo === item.tipo && actual.id === item.id
            ? <Resolver item={item} onCerrar={() => setActual(null)} onQuitar={() => quitar(item)} />
            : <Button sm disabled={!!actual} onClick={() => setActual(item)}>Abrir</Button>}
        </Card>
      ))}
    </Section>
  )
}

function Resolver({ item, onCerrar, onQuitar }: { item: PendienteApi; onCerrar: () => void; onQuitar: () => void }) {
  const toast = useToast()
  const [decision, setDecision] = useState<Revision>('APROBADA')
  const [motivo, setMotivo] = useState('')
  const [cliente, setCliente] = useState('')
  const [cuidador, setCuidador] = useState('')
  const registro = item.tipo === 'registro'
  const solicitud = useMutation({
    mutationFn: async () => registro
      ? (await revisarRegistro(item.id, decision, motivo.trim())).ESTADO_REVISION
      : (await resolverDisputa(item.id, Number(cliente), Number(cuidador), motivo.trim())).ESTADO.replaceAll('_', ' '),
    onSuccess: (estado, _variables, sesion) => {
      if (obtenerSesion()?.usuario.id !== sesion) return
      toast(registro ? `Revisión guardada · ${estado}` : `Disputa cerrada · ${estado}`, 'check')
      onQuitar()
    },
    onMutate: () => obtenerSesion()?.usuario.id,
  })
  const error = solicitud.error

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (motivo.trim() && !solicitud.isPending) solicitud.mutate()
  }

  return (
    <form className="issue50-form" onSubmit={enviar}>
      {registro ? (
        <label>Decisión <select value={decision} disabled={solicitud.isPending} onChange={e => setDecision(e.target.value === 'RECHAZADA' ? 'RECHAZADA' : 'APROBADA')}>
          <option value="APROBADA">Aprobar</option>
          <option value="RECHAZADA">Rechazar</option>
        </select></label>
      ) : (
        <>
          <Input etiqueta="Monto para el cliente (HNL)" type="number" min={0} step="0.01" required value={cliente} disabled={solicitud.isPending} onChange={e => setCliente(e.target.value)} />
          <Input etiqueta="Monto bruto para el cuidador (HNL)" type="number" min={0} step="0.01" required value={cuidador} disabled={solicitud.isPending} onChange={e => setCuidador(e.target.value)} />
        </>
      )}
      <Textarea etiqueta={registro ? 'Motivo de revisión' : 'Resolución'} value={motivo} required maxLength={registro ? 120 : 200} disabled={solicitud.isPending} onChange={e => setMotivo(e.target.value)} />
      {error && <p role="alert">{error.message}{error instanceof ErrorApi && error.status === 409 && ' Si ya fue atendido, puedes quitarlo de tu bandeja.'}</p>}
      <div className="row wrap">
        <Button type="submit" variante="pri" cargando={solicitud.isPending} disabled={solicitud.isPending || !motivo.trim()}>{registro ? 'Guardar revisión' : 'Resolver disputa'}</Button>
        <Button disabled={solicitud.isPending} onClick={onCerrar}>Cerrar</Button>
        <Button variante="ghost" disabled={solicitud.isPending} onClick={onQuitar}>Quitar de la bandeja</Button>
      </div>
    </form>
  )
}
