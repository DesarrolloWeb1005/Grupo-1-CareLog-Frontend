import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button, Card, Chip, Estado, Flag, IGrid, Icon, Meta, Note, PageHeader, Section, Tile, useToast } from '../../components/ui'
import { MapaTurnos } from '../../components/MapaTurnos'
import { reclamarTurno } from '../../servicios/cuidador'
import { listarDisponibles, type OfertaApi } from '../../servicios/consultas'
import { useConsulta } from '../../lib/useConsulta'
import { mensajeReclamo } from '../../lib/errores'
import { calcularPago, dinero } from '../../lib/pagos'
import { fechas, iconoDeTurno } from '../../lib/fechas'
import { ubicacionActual } from '../../lib/ubicacion'
import { useSesion } from '../../context/SesionContext'
import { exigirSesionVigente } from '../../servicios/api'

/** Centro del mapa cuando no hay permiso de ubicación: 15°33'45.8"N 88°01'23.4"W. */
const ZONA_BASE = { lat: 15.562722, lng: -88.023167 }

const neto = (o: OfertaApi) => calcularPago({ tarifa: o.TARIFA_BASE_HORA, horas: o.HORAS_ESTIMADAS, bono: o.BONO_URGENCIA }).neto

function impedimento(o: OfertaApi, verificado: boolean) {
  if (!verificado) return 'La agencia aún no habilita tu perfil'
  if (o.CERTIFICACIONES_FALTANTES.length) return `Falta ${o.CERTIFICACIONES_FALTANTES.join(', ')}`
  if (!o.PUEDE_ELEVAR) return 'Requiere elevar o trasladar'
  return o.CONFLICTO ? 'Choca con tu turno' : null
}

/** Buscar turnos: mapa + detalle + lista. Reclama con `POST /shifts/claim`. */
export function Buscar() {
  const navegar = useNavigate()
  const toast = useToast()
  const cliente = useQueryClient()
  const { sesion } = useSesion()
  const [seleccion, setSeleccion] = useState<string | null>(null)
  const [soloNoche, setSoloNoche] = useState(false)
  const posicion = useConsulta('posicion', () => ubicacionActual().catch(() => null))
  const ofertas = useConsulta(
    `disponibles-${posicion.data ? `${posicion.data.lat},${posicion.data.lng}` : 'sin-gps'}`,
    signal => listarDisponibles(posicion.data ?? undefined, signal),
    30_000,
  )
  const reclamar = useMutation({
    mutationFn: async (id: string) => {
      const ubicacion = await ubicacionActual()
      exigirSesionVigente(sesion)
      return reclamarTurno(id, ubicacion)
    },
    onSuccess: () => {
      void cliente.invalidateQueries({ queryKey: ['turnos-cuidador'] })
      toast('Turno asignado')
      navegar('/cuidador/agenda')
    },
  })

  const esNocturno = (o: OfertaApi) => { const h = Number(fechas.hora(o.FECHA_HORA_INICIO).slice(0, 2)); return h >= 18 || h < 6 }
  const visibles = (ofertas.data?.TURNOS ?? []).filter(o => !soloNoche || esNocturno(o))
  const actual = visibles.find(o => o.ID_TURNO === seleccion) ?? visibles[0]
  const verificado = ofertas.data?.PERFIL_VERIFICADO ?? false
  const bloqueo = actual ? impedimento(actual, verificado) : null

  return (
    <>
      <PageHeader
        title="Buscar turnos"
        actions={<div className="chips"><Chip activo={soloNoche} icon="moon" onClick={() => setSoloNoche(v => !v)}>Noche</Chip></div>}
      />
      {posicion.data === null && <Note tone="warn" icon="pin">Permite el acceso a tu ubicación para ver distancias y tomar turnos.</Note>}
      {ofertas.data && !verificado && <Note tone="warn" icon="lock">Tu agencia todavía no ha habilitado tu perfil para tomar turnos.</Note>}

      {ofertas.isPending ? <Estado tipo="cargando" /> : ofertas.error ? (
        <Estado tipo="error" detalle={ofertas.error.message} accion={<Button sm icon="refresh" onClick={() => void ofertas.refetch()}>Reintentar</Button>} />
      ) : !actual ? (
        <Estado tipo="vacio" titulo="No hay turnos disponibles" detalle="Aparecerán cuando una familia publique uno." />
      ) : (
        <>
          <Card style={{ padding: 0, overflow: 'hidden' }}>
            <MapaTurnos
              pins={visibles.map(o => ({ id: o.ID_TURNO, lat: o.LATITUD, lng: o.LONGITUD, etiqueta: dinero(neto(o)).replace('.00', '') }))}
              seleccionado={actual.ID_TURNO}
              onElegir={setSeleccion}
              centroRadio={posicion.data ?? ZONA_BASE}
              ubicacionCuidador={posicion.data ?? ZONA_BASE}
              radioKm={10}
              alto={320}
            />
            <div className="split" style={{ padding: 22, alignItems: 'center' }}>
              <div>
                <div className="row">
                  <span className="ti ok"><Icon name={iconoDeTurno(actual.TITULO)} size="xl" /></span>
                  <div className="grow"><b style={{ fontSize: '1.25rem' }}>{actual.TITULO}</b><div className="sub">{actual.TAREAS.join(' · ') || 'Sin tareas'}</div></div>
                </div>
                <p className="sub">La dirección exacta y el paciente se muestran al tomar el turno.</p>
              </div>
              <div>
                <div className="g g2" style={{ gap: 10 }}>
                  <Tile icon="cal" value={fechas.corta(actual.FECHA_HORA_INICIO)} label={fechas.horario(actual.FECHA_HORA_INICIO, actual.FECHA_HORA_FIN)} />
                  <Tile icon="dollar" value={dinero(neto(actual)).replace('.00', '')} label="para ti" />
                </div>
                <Button variante="pri" icon="check" cargando={reclamar.isPending} disabled={reclamar.isPending || Boolean(bloqueo)} onClick={() => reclamar.mutate(actual.ID_TURNO)}>Tomar turno</Button>
              </div>
            </div>
          </Card>

          {bloqueo && <div style={{ marginTop: 14 }}><Note tone="warn" icon="lock">{bloqueo}.</Note></div>}
          {reclamar.isError && <p role="alert">{mensajeReclamo(reclamar.error)}</p>}

          <Section title="Turnos disponibles" icon="search">
            <IGrid min={270}>
              {visibles.map(o => {
                const motivo = impedimento(o, verificado)
                return (
                  <button key={o.ID_TURNO} type="button" className={`icard col ${o.ID_TURNO === actual.ID_TURNO ? 'sel' : ''}`} style={{ opacity: motivo ? 0.55 : 1 }} onClick={() => { setSeleccion(o.ID_TURNO); reclamar.reset() }}>
                    <span className="row" style={{ width: '100%' }}>
                      <span className={`ti ${motivo ? 'neu' : 'ok'}`}><Icon name={motivo ? 'lock' : iconoDeTurno(o.TITULO)} size="l" /></span>
                      <span className="grow"><b>{o.TITULO}</b><span className="sub" style={{ display: 'block' }}>{fechas.corta(o.FECHA_HORA_INICIO)} · {fechas.hora(o.FECHA_HORA_INICIO)}</span></span>
                      <b style={{ fontSize: '1.1rem', color: 'var(--pri-text)' }}>{dinero(neto(o))}</b>
                    </span>
                    {o.DISTANCIA_KM !== null && <span className="meta" style={{ margin: 0 }}><Meta icon="pin">{o.DISTANCIA_KM} km aprox.</Meta></span>}
                    {motivo && <Flag tone={o.CONFLICTO ? 'bad' : 'neu'} icon="lock">{motivo}</Flag>}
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
