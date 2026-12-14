import { useState } from 'react'
import {
  Avatar, Bar, Button, Card, CardTitle, Chips, DateBox, Estado, Flag, IGrid, IconCard, Input, Meta, Modal,
  Note, NumberStepper, PageHeader, Section, StateBadge, Stats, Steps, Switch, Tabs, Textarea, Tile, useToast,
} from '../../components/ui'
import { FLUJO, type EstadoTurno } from '../../lib/estados'
import { calcularPago, dinero } from '../../lib/pagos'

/** Página de revisión de componentes: se ve igual en tema claro y oscuro. Ruta `/_ui`. */
export function KitUI() {
  const toast = useToast()
  const [chip, setChip] = useState('todos')
  const [tab, setTab] = useState('a')
  const [sw, setSw] = useState(true)
  const [n, setN] = useState(4)
  const [modal, setModal] = useState(false)
  const [estado, setEstado] = useState<EstadoTurno>('IN_PROGRESS')
  const pago = calcularPago({ tarifa: 28, horas: n, bono: 15 })

  return (
    <>
      <PageHeader title="Kit de componentes" actions={<Button variante="pri" icon="plus" onClick={() => toast('Hola desde el toast')}>Mostrar toast</Button>} />

      <Section title="Botones" icon="grid">
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <Button>Normal</Button><Button variante="pri">Principal</Button><Button variante="acc">Acento</Button>
          <Button variante="danger">Peligro</Button><Button variante="dsolid">Peligro sólido</Button><Button variante="ghost">Fantasma</Button>
          <Button sm>Pequeño</Button><Button disabled>Deshabilitado</Button><Button cargando>Cargando</Button>
        </div>
      </Section>

      <Section title="Indicadores" icon="gauge">
        <Stats>
          <Tile icon="pin" value="38 m" label="llegó 09:04" />
          <Tile icon="pill" value="12:30" label="medicina" tone="warn" />
          <Tile icon="alert" value="1" label="riesgo alto" tone="bad" />
          <Tile icon="lock" value={dinero(pago.bruto)} label="retenido" tone="neu" onClick={() => toast('Tile con acción')} />
        </Stats>
      </Section>

      <Section title="Estado del turno" icon="activity">
        <Card>
          <div className="row" style={{ flexWrap: 'wrap', marginBottom: 20 }}>
            {[...FLUJO, 'CANCELLED_NO_FEE', 'CANCELLED_WITH_PENALTY'].map((e) => (
              <button key={e} type="button" onClick={() => setEstado(e as EstadoTurno)} style={{ all: 'unset', cursor: 'pointer' }}>
                <StateBadge estado={e as EstadoTurno} />
              </button>
            ))}
          </div>
          <Steps estado={estado} horas={{ DRAFT: '1 dic', PUBLISHED: '1 dic', CLAIMED: '1 dic 14:40', IN_PROGRESS: '09:04' }} />
        </Card>
      </Section>

      <Section title="Controles" icon="settings">
        <Card style={{ display: 'grid', gap: 16 }}>
          <Chips valor={chip} onChange={setChip} opciones={[{ valor: 'todos', etiqueta: 'Todos' }, { valor: 'activos', etiqueta: 'Activos', icon: 'activity' }, { valor: 'pasados', etiqueta: 'Pasados' }]} />
          <Tabs valor={tab} onChange={setTab} opciones={[{ valor: 'a', etiqueta: 'Próximos', icon: 'cal' }, { valor: 'b', etiqueta: 'Historial', icon: 'clock' }]} />
          <div className="row">
            <Switch activo={sw} onChange={setSw} etiqueta="Interruptor de ejemplo" /> <span>Interruptor de ejemplo</span>
            <NumberStepper valor={n} onChange={setN} sufijo=" h" etiqueta="Horas" />
            <span className="sub">Neto estimado: <b>{dinero(pago.neto)}</b></span>
          </div>
          <Input icon="mail" etiqueta="Correo" placeholder="correo@ejemplo.com" />
          <Input icon="lock" etiqueta="Con error" error="Mensaje de error de ejemplo" />
          <Textarea etiqueta="Nota" placeholder="Escribe una nota…" />
          <Bar value={62} />
        </Card>
      </Section>

      <Section title="Avisos y etiquetas" icon="bell">
        <div style={{ display: 'grid', gap: 10 }}>
          <Note icon="alert">Información general.</Note>
          <Note tone="warn" icon="alert">Falta registrar la medicina. Pago en revisión.</Note>
          <Note tone="bad" icon="alert">No se pudo completar la acción.</Note>
          <Note tone="ok" icon="check">Todo en orden.</Note>
          <div className="row"><Flag tone="ok" icon="check">Verificado</Flag><Flag tone="warn" icon="clock">Por vencer</Flag><Flag tone="bad" icon="alert">Riesgo</Flag><Flag>Neutro</Flag></div>
        </div>
      </Section>

      <Section title="Tarjetas" icon="list">
        <IGrid>
          <IconCard icon="pen" tone="warn" title="Borrador sin publicar" sub="lun 14" onClick={() => toast('Abierto')} />
          <IconCard icon="lock" tone="neu" title="Sin acción" sub="deshabilitada" />
          <Card><CardTitle icon="user" right={<Flag tone="ok">Activo</Flag>}>Cuidador</CardTitle>
            <div className="row"><Avatar iniciales="KR" /><div className="grow"><b>Karla Reyes</b><div className="meta"><Meta icon="clock">09:00–13:00</Meta><Meta icon="pin">Calle Robles</Meta></div></div><DateBox dia="lun" numero="7" mes="dic" /></div>
          </Card>
        </IGrid>
      </Section>

      <Section title="Estados de pantalla" icon="inbox">
        <IGrid>
          <Estado tipo="vacio" /><Estado tipo="cargando" /><Estado tipo="error" detalle="No pudimos cargar los datos." accion={<Button sm icon="refresh">Reintentar</Button>} />
        </IGrid>
      </Section>

      <Section title="Modal" icon="alert">
        <Button onClick={() => setModal(true)}>Abrir modal</Button>
        <Modal abierto={modal} titulo="Modal de ejemplo" subtitulo="Se cierra con Esc" onCerrar={() => setModal(false)}>
          <p>Contenido del modal.</p>
          <Button variante="pri" block onClick={() => setModal(false)}>Listo</Button>
        </Modal>
      </Section>
    </>
  )
}
