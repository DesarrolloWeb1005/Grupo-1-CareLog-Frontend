import { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { Button, Card, Chip, Estado, Flag, IGrid, Icon, Meta, Note, PageHeader, Section, Tile, useToast } from '../../components/ui'
import { MapaTurnos } from '../../components/MapaTurnos'
import { certificacionesFaltantes, cumpleCertificaciones, listarOfertas, reclamarTurno } from '../../servicios/cuidador'
import { useAsync } from '../../lib/useAsync'
import { mensajeReclamo } from '../../lib/errores'
import { calcularPago, dinero } from '../../lib/pagos'
import { TAREAS } from '../../mocks/turnos'
import { MI_UBICACION, type Oferta } from '../../mocks/cuidador'
import { distanciaMetros } from '../../lib/geo'

/** Buscar turnos: mapa + detalle + lista. Steve (S3): `POST /shifts/claim` con lat, lng y la clave de idempotencia. */
export function Buscar() {
  const navegar = useNavigate()
  const toast = useToast()
  const ofertas = useAsync(listarOfertas)
  const [seleccion, setSeleccion] = useState<string | null>(null)
  const [distancia, setDistancia] = useState(true)
  const [soloNoche, setSoloNoche] = useState(false)
  const [reclamando, setReclamando] = useState(false)
  /** Se genera una vez por intento y se reutiliza en los reintentos. */
  const clave = useRef(crypto.randomUUID())

  const visibles = useMemo(() =>
    (ofertas.datos ?? []).filter(
      (o) =>
        (!distancia ||
          distanciaMetros(MI_UBICACION, o) <= 10_000) &&
        (!soloNoche || o.tipo === 'Nocturno'),
      ),
    [ofertas.datos, distancia, soloNoche],
  )
  const actual: Oferta | undefined = visibles.find((o) => o.id === seleccion) ?? visibles[0]
  const disponible = (o: Oferta) => cumpleCertificaciones(o) && !o.conflicto

  const reclamar = async (o: Oferta) => {
    setReclamando(true)
    try {
      await reclamarTurno(o.id, clave.current)
      clave.current = crypto.randomUUID()
      toast('¡Turno tuyo!')
      navegar('/cuidador/agenda')
    } catch (e) {
      toast(mensajeReclamo(e), 'alert') // la clave se conserva para reintentar
    } finally {
      setReclamando(false)
    }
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

      {ofertas.cargando ? <Estado tipo="cargando" /> : ofertas.error ? (
        <Estado tipo="error" detalle={ofertas.error} accion={<Button sm icon="refresh" onClick={ofertas.recargar}>Reintentar</Button>} />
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
                <div style={{ marginTop: 12 }}>
                  {disponible(actual)
                    ? <Button variante="pri" block icon="check" cargando={reclamando} onClick={() => reclamar(actual)}>Tomar turno</Button>
                    : <Button block icon="lock" disabled>No disponible</Button>}
                </div>
              </div>
            </div>
          </Card>

          {!cumpleCertificaciones(actual) && <div style={{ marginTop: 14 }}><Note tone="warn" icon="lock">Te falta: {certificacionesFaltantes(actual).join(', ')}. Súbela en Certificaciones para poder tomar este turno.</Note></div>}
          {actual.conflicto && <div style={{ marginTop: 14 }}><Note tone="bad" icon="clock">Este turno choca con uno que ya tienes.</Note></div>}

          <Section title="Turnos cerca" icon="search">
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
