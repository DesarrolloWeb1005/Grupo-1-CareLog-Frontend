import { useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card, Chip, Estado, Flag, IGrid, Icon, Input, Meta, Note, PageHeader, Section, Tile, useToast } from '../../components/ui'
import { MapaTurnos } from '../../components/MapaTurnos'
import { certificacionesFaltantes, cumpleCertificaciones, listarOfertas, reclamarTurno } from '../../servicios/cuidador'
import { mensajeReclamo } from '../../lib/errores'
import { calcularPago, dinero } from '../../lib/pagos'
import { TAREAS } from '../../mocks/turnos'
import { MI_UBICACION, type Oferta } from '../../mocks/cuidador'
import { distanciaMetros } from '../../lib/geo'
import { ubicacionActual } from '../../lib/ubicacion'
import { esIdTurno } from '../../servicios/turnosCuidador'
import { useSesion } from '../../context/SesionContext'
import { exigirSesionVigente } from '../../servicios/api'

/** Buscar turnos: mapa + detalle + lista. Steve (S3): `POST /shifts/claim` con lat, lng y la clave de idempotencia. */
export function Buscar() {
  const navegar = useNavigate()
  const toast = useToast()
  const ofertas = useQuery({ queryKey: ['ofertas-ejemplo'], queryFn: listarOfertas })
  const cliente = useQueryClient()
  const { sesion } = useSesion()
  const [idTurno, setIdTurno] = useState('')
  const [seleccion, setSeleccion] = useState<string | null>(null)
  const [distancia, setDistancia] = useState(true)
  const [soloNoche, setSoloNoche] = useState(false)
  const reclamar = useMutation({
    mutationFn: async (id: string) => {
      const ubicacion = await ubicacionActual()
      exigirSesionVigente(sesion)
      return reclamarTurno(id, ubicacion)
    },
    onSuccess: () => {
      void cliente.invalidateQueries({ queryKey: ['agenda-cuidador', sesion?.usuario.id] })
      toast('Turno asignado')
      navegar('/cuidador/agenda')
    },
  })

  const visibles = useMemo(() =>
    (ofertas.data ?? []).filter(
      (o) =>
        (!distancia ||
          distanciaMetros(MI_UBICACION, o) <= 10_000) &&
        (!soloNoche || o.tipo === 'Nocturno'),
      ),
    [ofertas.data, distancia, soloNoche],
  )
  const actual: Oferta | undefined = visibles.find((o) => o.id === seleccion) ?? visibles[0]
  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!reclamar.isPending && esIdTurno(idTurno.trim())) reclamar.mutate(idTurno.trim())
  }

  return (
    <>
      <PageHeader
        title="Buscar turnos"
        actions={
          <div className="chips">
            <Chip activo={distancia} icon="pin" onClick={() => setDistancia((v) => !v)}>10 km</Chip>
            <Chip activo={false} icon="cal" onClick={() => toast('Mostrando esta semana', 'cal')}>Semana</Chip>
            <Chip activo={soloNoche} icon="moon" onClick={() => setSoloNoche((v) => !v)}>Noche</Chip>
          </div>
        }
      />

      <Card style={{ marginBottom: 16 }}>
        <form onSubmit={enviar}>
          <label htmlFor="turno-publicado">ID del turno publicado</label>
          <p className="sub">Pide a la familia el ID que aparece al final de la URL del detalle del turno y permite el acceso a tu ubicación.</p>
          <div className="row">
            <Input id="turno-publicado" etiqueta="ID del turno publicado" value={idTurno} onChange={e => {
              setIdTurno(e.target.value)
              reclamar.reset()
            }} disabled={reclamar.isPending} />
            <Button type="submit" variante="pri" cargando={reclamar.isPending} disabled={reclamar.isPending || !esIdTurno(idTurno.trim())}>Tomar turno</Button>
          </div>
          {reclamar.isError && <p role="alert">{mensajeReclamo(reclamar.error)}</p>}
        </form>
      </Card>
      {ofertas.isPending ? <Estado tipo="cargando" /> : ofertas.error ? (
        <Estado tipo="error" detalle={ofertas.error.message} accion={<Button sm icon="refresh" onClick={() => void ofertas.refetch()}>Reintentar</Button>} />
      ) : !actual ? (
        <Estado tipo="vacio" titulo="No hay turnos con esos filtros" detalle="Prueba con una distancia mayor o quita el filtro de noche." />
      ) : (
        <>
          <Card style={{ padding: 0, overflow: 'hidden' }}>
            <MapaTurnos
              pins={visibles.map((o) => ({
                id: o.id,
                lat: o.lat,
                lng: o.lng,
                etiqueta: dinero(calcularPago(o).neto).replace('.00', ''),
              }))}
              seleccionado={actual.id}
              onElegir={setSeleccion}
              centroRadio={MI_UBICACION}
              ubicacionCuidador={MI_UBICACION}
              radioKm={10}
              alto={320}
            />
            <div className="split" style={{ padding: 22, alignItems: 'center' }}>
              <div>
                <div className="row">
                  <span className="ti ok"><Icon name={actual.icono} size="xl" /></span>
                  <div className="grow"><b style={{ fontSize: '1.25rem' }}>{actual.tipo}</b><div className="sub">{actual.paciente}</div></div>
                </div>
                <div className="row" style={{ gap: 10, marginTop: 14 }}>
                  {actual.tareas.map((t) => (
                    <span key={t} className={`ti ${t === 'pill' ? 'warn' : 'ok'}`} title={TAREAS[t][1]}><Icon name={TAREAS[t][0]} size="l" /></span>
                  ))}
                </div>
              </div>
              <div>
                <div className="g g2" style={{ gap: 10 }}>
                  <Tile icon="cal" value={actual.fecha} label={actual.horario} />
                  <Tile icon="dollar" value={dinero(calcularPago(actual).neto).replace('.00', '')} label="para ti" />
                </div>
                <p className="sub">Turno de ejemplo</p>
              </div>
            </div>
          </Card>

          {!cumpleCertificaciones(actual) && <div style={{ marginTop: 14 }}><Note tone="warn" icon="lock">Te falta: {certificacionesFaltantes(actual).join(', ')}. Súbela en Certificaciones para poder tomar este turno.</Note></div>}
          {actual.conflicto && <div style={{ marginTop: 14 }}><Note tone="bad" icon="clock">Este turno choca con uno que ya tienes.</Note></div>}

          <Section title="Ofertas de ejemplo" icon="search">
            <IGrid min={270}>
              {visibles.map((o) => {
                const ok = cumpleCertificaciones(o)
                return (
                  <button key={o.id} type="button" className={`icard col ${o.id === actual.id ? 'sel' : ''}`} style={{ opacity: ok ? 1 : 0.55 }} onClick={() => setSeleccion(o.id)}>
                    <span className="row" style={{ width: '100%' }}>
                      <span className={`ti ${ok ? 'ok' : 'neu'}`}><Icon name={ok ? o.icono : 'lock'} size="l" /></span>
                      <span className="grow"><b>{o.tipo}</b><span className="sub" style={{ display: 'block' }}>{o.paciente}</span></span>
                      <b style={{ fontSize: '1.1rem', color: 'var(--pri-text)' }}>{dinero(calcularPago(o).neto)}</b>
                    </span>
                    <span className="meta" style={{ margin: 0 }}>
                      <Meta icon="pin">
                        {(distanciaMetros(MI_UBICACION, o) / 1000).toFixed(1)} km
                      </Meta>
                    </span>
                    {o.conflicto ? <Flag tone="bad" icon="clock">Choca con tu turno</Flag> : !ok && <Flag icon="lock">Falta {certificacionesFaltantes(o).join(', ')}</Flag>}
                  </button>
                )
              })}
            </IGrid>
          </Section>
        </>
      )}
    </>
  )
}
