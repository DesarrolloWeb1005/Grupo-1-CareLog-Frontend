import { Button, Card, Estado, Icon, Note, PageHeader, Section, Stats, Tile, useToast } from '../../components/ui'
import { listarAsientos } from '../../servicios/sistema'
import { useAsync } from '../../lib/useAsync'
import { descargarCsv } from '../../lib/csv'
import { dinero } from '../../lib/pagos'

/** Libro mayor de doble entrada (solo se agregan asientos). Steve (S6): sin endpoint todavía. */
export function LibroMayor() {
  const toast = useToast()
  const { datos, cargando, error, recargar } = useAsync(listarAsientos)

  if (cargando) return <Estado tipo="cargando" />
  if (error || !datos) return <Estado tipo="error" detalle={error ?? undefined} accion={<Button sm icon="refresh" onClick={recargar}>Reintentar</Button>} />

  const lineas = datos.flatMap((a) => a.lineas)
  const diferencia = +(lineas.reduce((s, l) => s + l.debito, 0) - lineas.reduce((s, l) => s + l.credito, 0)).toFixed(2)
  const cuadra = diferencia === 0

  const exportar = () => {
    descargarCsv('libro-mayor.csv', [['transaccion', 'tipo', 'turno', 'cuenta', 'debito', 'credito'], ...datos.flatMap((a) => a.lineas.map((l) => [a.id, a.tipo, a.turno, l.cuenta, l.debito, l.credito]))])
    toast('CSV exportado', 'upload')
  }

  return (
    <>
      <PageHeader title="Libro mayor" actions={<Button icon="upload" onClick={exportar}>Exportar</Button>} />
      <Stats>
        <Tile icon="lock" value={dinero(8420)} label="en custodia" />
        <Tile icon="award" value={dinero(3115)} label="por pagar" tone="neu" />
        <Tile icon="dollar" value={dinero(1947)} label="ingreso de diciembre" />
        <Tile icon={cuadra ? 'check' : 'alert'} value={dinero(Math.abs(diferencia))} label="diferencia" tone={cuadra ? 'ok' : 'bad'} />
      </Stats>

      <Section title="Asientos" icon="book">
        <Card style={{ padding: '8px 20px', overflowX: 'auto' }}>
          <table>
            <thead><tr><th>Transacción</th><th>Cuenta</th><th className="num">Débito</th><th className="num">Crédito</th></tr></thead>
            <tbody>
              {datos.map((a) =>
                a.lineas.map((l, n) => (
                  <tr key={a.id + l.cuenta}>
                    {n === 0 && (
                      <td rowSpan={a.lineas.length}>
                        <div className="row">
                          <span className={`ti ${a.tono}`}><Icon name={a.icono} /></span>
                          <div><b className="mono" style={{ fontSize: '.8125rem' }}>{a.tipo}</b><div className="sub mono">{a.id} · {a.turno}</div></div>
                        </div>
                      </td>
                    )}
                    <td className="mono" style={l.credito ? { paddingLeft: 28 } : undefined}>{l.cuenta}</td>
                    <td className="num">{l.debito ? dinero(l.debito) : ''}</td>
                    <td className="num">{l.credito ? dinero(l.credito) : ''}</td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
        </Card>
        <div style={{ marginTop: 16 }}><Note tone={cuadra ? undefined : 'bad'} icon="lock">Solo se agregan asientos; un ajuste es un asiento nuevo. Débitos = créditos.</Note></div>
      </Section>
    </>
  )
}
