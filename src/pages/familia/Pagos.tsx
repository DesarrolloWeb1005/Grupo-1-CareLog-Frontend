import { useState } from "react";
import { useNavigate } from "react-router";
import {
  Button,
  Confirmar,
  Estado,
  IGrid,
  IconCard,
  Note,
  PageHeader,
  Section,
  Stats,
  Tile,
  useToast,
} from "../../components/ui";
import { ModalTarjeta } from "../../components/ModalTarjeta";
import {
  obtenerResumenPagos,
  liberarPagoFamilia,
} from "../../servicios/turnos";
import { elegirMetodoPredeterminado } from "../../servicios/metodosPago";
import { useAsync } from "../../lib/useAsync";
import { calcularPago, dinero } from "../../lib/pagos";
import { puedeLiberarPago } from "../../lib/liberaciones";
import { CUIDADORES, type Turno } from "../../mocks/turnos";

export function Pagos() {
  const navegar = useNavigate();
  const toast = useToast();
  const { datos, cargando, error, recargar } = useAsync(obtenerResumenPagos);
  const [agregando, setAgregando] = useState(false);
  const [liberando, setLiberando] = useState<Turno | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const tarjetaGuardada = () => {
    setAgregando(false);
    recargar();
    toast("Método de pago guardado", "check");
  };
  const hacerPredeterminada = (id: string) => {
    try {
      elegirMetodoPredeterminado(id);
      recargar();
      toast("Tarjeta predeterminada actualizada", "check");
    } catch (e) {
      toast(e instanceof Error ? e.message : "No se pudo actualizar.", "alert");
    }
  };
  const confirmarLiberacion = async () => {
    if (!liberando) return;

    setOcupado(true);

    try {
      await liberarPagoFamilia(liberando.id);
      toast("Pago liberado en la demostración", "check");
      setLiberando(null);
      recargar();
    } catch (e) {
      toast(e instanceof Error ? e.message : "No se pudo liberar.", "alert");
    } finally {
      setOcupado(false);
    }
  };

  if (cargando) return <Estado tipo="cargando" />;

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

  const destinatario = liberando
    ? (CUIDADORES.find((c) => c.id === liberando.cuidadorId)?.nombre ??
      "Cuidador asignado")
    : "";

  return (
    <>
      <PageHeader
        title="Pagos"
        actions={
          <Button icon="plus" onClick={() => setAgregando(true)}>
            Agregar método
          </Button>
        }
      />

      {!datos.tarjeta && (
        <Note tone="warn" icon="alert">
          Agregá una tarjeta predeterminada para preparar los cobros de los
          turnos.
        </Note>
      )}

      <Stats>
        <Tile
          icon="lock"
          value={dinero(datos.retenido)}
          label={`retenido · ${datos.turnosRetenidos.length} turnos`}
        />

        <Tile
          icon="check"
          value={dinero(datos.pagadoMes)}
          label="pagado en diciembre"
        />

        <Tile
          icon="x"
          value={dinero(datos.penalizaciones)}
          label="penalizaciones"
          tone="bad"
        />

        <Tile
          icon="wallet"
          value={datos.tarjeta || "Sin tarjeta"}
          label="predeterminada"
          tone="neu"
        />
      </Stats>

      <Section title="Métodos de pago" icon="wallet">
        <IGrid min={250}>
          {datos.metodos.map((m) => (
            <div key={m.id} className="issue50-metodo">
              <div>
                <b>
                  {m.marca} •••• {m.ultimos4}
                </b>
                <div className="sub">
                  {m.predeterminada
                    ? "Tarjeta predeterminada"
                    : "Tarjeta guardada"}
                </div>
              </div>

              <Button
                sm
                disabled={m.predeterminada}
                icon={m.predeterminada ? "check" : "wallet"}
                onClick={() => hacerPredeterminada(m.id)}
              >
                {m.predeterminada ? "Predeterminada" : "Usar por defecto"}
              </Button>
            </div>
          ))}
        </IGrid>
      </Section>

      <Section title="Se libera" icon="clock">
        <IGrid min={260}>
          {datos.turnosRetenidos.map((t) => {
            const disponible = puedeLiberarPago(t);

            return (
              <div key={t.id} className="issue50-pendiente">
                <IconCard
                  icon={t.icono}
                  tone={t.auditoria ? "warn" : "ok"}
                  title={`${t.tipo} · ${t.para}`}
                  sub={
                    t.auditoria
                      ? "En revisión"
                      : t.estado === "COMPLETED"
                        ? "Cierre completado"
                        : t.estado === "IN_PROGRESS"
                          ? "En curso"
                          : "Aún no empieza"
                  }
                  onClick={() => navegar(`/familia/turnos/${t.id}`)}
                  right={<b>{dinero(calcularPago(t).bruto)}</b>}
                />

                {t.estado === "COMPLETED" && !t.auditoria && (
                  <Button
                    sm
                    variante="pri"
                    icon="check"
                    disabled={!disponible}
                    onClick={() => setLiberando(t)}
                  >
                    {disponible
                      ? "Confirmar liberación"
                      : "Disponible después de 24 h"}
                  </Button>
                )}
              </div>
            );
          })}
        </IGrid>
      </Section>

      <Section title="Movimientos" icon="list">
        <IGrid min={260}>
          {datos.movimientos.map((m, i) => (
            <IconCard
              key={i}
              icon={m.icono}
              tone={m.tono}
              title={m.titulo}
              sub={m.detalle}
              right={<b>{dinero(m.monto)}</b>}
            />
          ))}
        </IGrid>
      </Section>

      <ModalTarjeta
        abierto={agregando}
        onCerrar={() => setAgregando(false)}
        onGuardado={tarjetaGuardada}
      />

      <Confirmar
        abierto={!!liberando}
        titulo="Confirmar liberación"
        subtitulo={liberando?.id}
        icono="check"
        textoConfirmar="Liberar pago"
        cargando={ocupado}
        onConfirmar={confirmarLiberacion}
        onCerrar={() => {
          if (!ocupado) setLiberando(null);
        }}
      >
        <div className="sl">
          <span>Destinatario</span>
          <b>{destinatario}</b>
        </div>

        <div className="sl">
          <span>Monto a liberar</span>
          <b>{liberando ? dinero(calcularPago(liberando).bruto) : dinero(0)}</b>
        </div>

        <Note icon="clock">
          La liberación requiere 24 horas desde el cierre del turno y no tener
          auditoría pendiente.
        </Note>
      </Confirmar>
    </>
  );
}
