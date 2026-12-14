import { useState } from "react";
import {
  Button,
  Card,
  Estado,
  Icon,
  Note,
  PageHeader,
  Section,
  Stats,
  Tile,
  useToast,
} from "../../components/ui";
import { useSesion } from "../../context/SesionContext";
import { listarLibroMayor, type AsientoApi } from "../../servicios/consultas";
import { useConsulta } from "../../lib/useConsulta";
import { fechas } from "../../lib/fechas";
import type { Asiento } from "../../mocks/sistema";
import { dinero } from "../../lib/pagos";

const CUENTAS = { CLIENTE: "client_funding", ESCROW: "escrow_hold", CUIDADOR: "caregiver_payable", PLATAFORMA: "platform_revenue", BANCO: "bank_payout" };

function aAsiento(a: AsientoApi): Asiento {
  const mala = a.TIPO === "PENALTY";
  return {
    id: a.ID_ASIENTO.slice(0, 8),
    tipo: a.TIPO,
    turno: a.TITULO ?? "—",
    icono: mala ? "x" : a.TIPO === "ESCROW_HOLD" ? "lock" : "check",
    fecha: fechas.clave(a.FECHA_HORA),
    tono: mala ? "bad" : "ok",
    lineas: a.LINEAS.map((l) => ({ cuenta: CUENTAS[l.CUENTA], debito: l.DEBITO, credito: l.CREDITO })),
  };
}

export function LibroMayor() {
  const toast = useToast();
  const { sesion } = useSesion();
  const [exportando, setExportando] = useState(false);
  const consulta = useConsulta("agencia-libro", listarLibroMayor, 30_000);
  const datos = consulta.data?.map(aAsiento);
  const cargando = consulta.isPending;
  const error = consulta.error?.message;
  const recargar = () => void consulta.refetch();

  if (cargando) {
    return <Estado tipo="cargando" />;
  }

  if (error || !datos) {
    return (
      <Estado
        tipo="error"
        detalle={error ?? undefined}
        accion={
          <Button sm icon="refresh" onClick={recargar}>
            Reintentar
          </Button>
        }
      />
    );
  }

  const lineas = datos.flatMap((a) => a.lineas);
  const debitos = +lineas
    .reduce((suma, linea) => suma + linea.debito, 0)
    .toFixed(2);
  const creditos = +lineas
    .reduce((suma, linea) => suma + linea.credito, 0)
    .toFixed(2);
  const ingresos = +lineas
    .filter((linea) => linea.cuenta === "platform_revenue")
    .reduce((suma, linea) => suma + linea.credito, 0)
    .toFixed(2);
  const diferencia = +(debitos - creditos).toFixed(2);
  const cuadra = diferencia === 0;
  const exportar = async () => {
    if (exportando) return;

    setExportando(true);

    try {
      const { descargarLibroMayorExcel } =
        await import("../../lib/libroMayorExcel");

      await descargarLibroMayorExcel(
        datos,
        sesion?.usuario.nombre ?? "Agencia",
      );

      toast("Libro mayor exportado a Excel", "upload");
    } catch (e) {
      toast(
        e instanceof Error ? e.message : "No se pudo generar el Excel",
        "alert",
      );
    } finally {
      setExportando(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Libro mayor"
        actions={
          <Button
            variante="pri"
            icon="upload"
            cargando={exportando}
            onClick={exportar}
          >
            Exportar Excel
          </Button>
        }
      />

      <Stats>
        <Tile icon="book" value={dinero(debitos)} label="total débitos" />

        <Tile
          icon="award"
          value={dinero(creditos)}
          label="total créditos"
          tone="neu"
        />

        <Tile
          icon="dollar"
          value={dinero(ingresos)}
          label="ingresos de plataforma"
        />

        <Tile
          icon={cuadra ? "check" : "alert"}
          value={dinero(Math.abs(diferencia))}
          label="diferencia"
          tone={cuadra ? "ok" : "bad"}
        />
      </Stats>

      <Section title="Asientos" icon="book">
        <Card
          style={{
            padding: "8px 20px",
            overflowX: "auto",
          }}
        >
          <table>
            <thead>
              <tr>
                <th>Transacción</th>
                <th>Cuenta</th>
                <th className="num">Débito</th>
                <th className="num">Crédito</th>
              </tr>
            </thead>

            <tbody>
              {datos.map((asiento) =>
                asiento.lineas.map((linea, indice) => (
                  <tr key={`${asiento.id}-${indice}`}>
                    {indice === 0 && (
                      <td rowSpan={asiento.lineas.length}>
                        <div className="row">
                          <span className={`ti ${asiento.tono}`}>
                            <Icon name={asiento.icono} />
                          </span>

                          <div>
                            <b className="mono">{asiento.tipo}</b>

                            <div className="sub mono">
                              {asiento.id} · {asiento.turno}
                            </div>

                            <div className="sub">{asiento.fecha}</div>
                          </div>
                        </div>
                      </td>
                    )}

                    <td
                      className="mono"
                      style={linea.credito ? { paddingLeft: 28 } : undefined}
                    >
                      {linea.cuenta}
                    </td>

                    <td className="num">
                      {linea.debito ? dinero(linea.debito) : ""}
                    </td>

                    <td className="num">
                      {linea.credito ? dinero(linea.credito) : ""}
                    </td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
        </Card>

        <div style={{ marginTop: 16 }}>
          <Note
            tone={cuadra ? undefined : "bad"}
            icon={cuadra ? "check" : "alert"}
          >
            Solo se agregan asientos. Un ajuste requiere un asiento nuevo.
            Débitos = créditos.
          </Note>
        </div>
      </Section>
    </>
  );
}
