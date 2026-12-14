import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  Button,
  Card,
  Chip,
  Estado,
  IGrid,
  Icon,
  Input,
  Modal,
  Note,
  PageHeader,
  Section,
  Stats,
  Textarea,
  Tile,
  useToast,
} from "../../components/ui";
import { ModalRetiro } from "../../components/ModalRetiro";
import {
  abrirDisputaCuidador,
  obtenerGanancias,
} from "../../servicios/turnoEnCurso";
import { useAsync } from "../../lib/useAsync";
import { dinero } from "../../lib/pagos";
import type { Movimiento } from "../../mocks/cuenta";
import { esIdTurno } from "../../servicios/turnosCuidador";

const MOTIVOS = [
  "La nota fue rechazada sin motivo",
  "El pago está incorrecto",
  "El cliente canceló sin avisar",
  "Otro",
];

export function Ganancias() {
  const toast = useToast();
  const { datos, cargando, error, recargar } = useAsync(obtenerGanancias);
  const [filtro, setFiltro] = useState<"todos" | "liberado" | "retenido">(
    "todos",
  );
  const [disputando, setDisputando] = useState(false);
  const [idTurno, setIdTurno] = useState("");
  const [movimiento, setMovimiento] = useState<Movimiento | null>(null);
  const [motivo, setMotivo] = useState(MOTIVOS[0]);
  const [detalle, setDetalle] = useState("");
  const [retirando, setRetirando] = useState(false);
  const [ultimaDisputa, setUltimaDisputa] = useState<{
    ID_DISPUTA: string;
    ID_TURNO: string;
    ESTADO: string;
  } | null>(null);
  const disputa = useMutation({
    mutationFn: () => abrirDisputaCuidador(idTurno.trim(), motivo, detalle),
    onSuccess: resultado => {
      setUltimaDisputa(resultado);
      toast("Disputa abierta", "scale");
      setDisputando(false);
      setDetalle("");
    },
  });
  const maxDetalle = 150 - motivo.length - 2;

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

  const visibles = datos.movimientos.filter(
    (m) =>
      filtro === "todos" ||
      (filtro === "liberado"
        ? m.tono === "ok"
        : m.tono !== "ok" && m.id !== "retiro"),
  );

  const maximo = Math.max(1, ...datos.semana.map(([, valor]) => valor));

  return (
    <>
      <PageHeader
        title="Ganancias"
        actions={<>
          <Button icon="scale" onClick={() => {
            disputa.reset();
            setIdTurno("");
            setDetalle("");
            setDisputando(true);
          }}>Abrir disputa</Button>
          <Button
            variante="pri"
            icon="upload"
            disabled={datos.disponible <= 0}
            onClick={() => setRetirando(true)}
          >
            Retirar {dinero(datos.disponible)}
          </Button>
        </>}
      />
      {ultimaDisputa?.ESTADO === "ABIERTA" && (
        <div role="status">
          <Note tone="ok" icon="scale">
            Disputa abierta · ID <code>{ultimaDisputa.ID_DISPUTA}</code>
            <span className="sub"> · Turno {ultimaDisputa.ID_TURNO}</span>
          </Note>
        </div>
      )}

      <Stats>
        <Tile
          icon="wallet"
          value={dinero(datos.disponible)}
          label="disponible"
        />

        <Tile
          icon="lock"
          value={dinero(datos.en24h)}
          label="en 24 h"
          tone="neu"
        />

        <Tile
          icon="alert"
          value={dinero(datos.enRevision)}
          label="en revisión"
          tone="warn"
        />

        <Tile icon="activity" value={dinero(datos.mes)} label="diciembre" />
      </Stats>

      <Section title="Esta semana" icon="activity">
        <Card>
          <div className="row between" style={{ marginBottom: 16 }}>
            <span className="sub">7 – 13 dic</span>

            <b style={{ fontSize: "1.25rem" }}>{dinero(datos.totalSemana)}</b>
          </div>

          <div className="sbars">
            {datos.semana.map(([dia, valor], i) => (
              <div key={dia}>
                <span
                  style={{
                    fontWeight: 600,
                    color: "var(--text)",
                  }}
                >
                  {valor ? dinero(valor) : ""}
                </span>

                <i
                  className={i === 0 ? "on" : ""}
                  style={{
                    height: Math.max(6, (valor / maximo) * 140),
                  }}
                />

                {dia}
              </div>
            ))}
          </div>
        </Card>
      </Section>

      <Section
        title="Movimientos de ejemplo"
        icon="list"
        action={
          <div className="chips">
            {(["todos", "liberado", "retenido"] as const).map((f) => (
              <Chip key={f} activo={filtro === f} onClick={() => setFiltro(f)}>
                {f[0].toUpperCase() + f.slice(1)}
              </Chip>
            ))}
          </div>
        }
      >
        {visibles.length === 0 ? (
          <Estado tipo="vacio" titulo="Sin movimientos en este filtro" />
        ) : (
          <IGrid min={260}>
            {visibles.map((m) => (
              <div key={m.id} className="icard col">
                <button
                  type="button"
                  className="issue50-movimiento"
                  onClick={() => setMovimiento(m)}
                  aria-label={`Ver detalle de ${m.titulo}`}
                >
                  <span className={`ti ${m.tono}`}>
                    <Icon name={m.icono} size="l" />
                  </span>

                  <span className="grow">
                    <b>{m.titulo}</b>

                    <span className="sub" style={{ display: "block" }}>
                      {m.detalle}
                    </span>
                  </span>

                  <b>{m.monto}</b>
                </button>

              </div>
            ))}
          </IGrid>
        )}
      </Section>

      {retirando && (
        <ModalRetiro
          disponible={datos.disponible}
          onCerrar={() => setRetirando(false)}
          onEnviado={(neto) => {
            setRetirando(false);
            toast(`Retiro solicitado · Neto ${dinero(neto)}`, "upload");
            recargar();
          }}
        />
      )}

      <Modal
        abierto={!!movimiento}
        titulo="Detalle del movimiento"
        subtitulo={movimiento?.id}
        icono="list"
        onCerrar={() => setMovimiento(null)}
      >
        <div className="issue50-form">
          <div className="sl">
            <span>Concepto</span>
            <b>{movimiento?.titulo}</b>
          </div>

          <div className="sl">
            <span>Descripción</span>
            <span>{movimiento?.detalle}</span>
          </div>

          <div className="sl">
            <span>Estado</span>
            <b>
              {movimiento?.tono === "ok"
                ? "Liberado"
                : movimiento?.tono === "warn"
                  ? "En revisión"
                  : "Retenido / pendiente"}
            </b>
          </div>

          <div className="sl tot">
            <span>Importe</span>
            <b>{movimiento?.monto}</b>
          </div>

          <Button onClick={() => setMovimiento(null)}>Cerrar</Button>
        </div>
      </Modal>

      <Modal
        abierto={!!disputando}
        titulo="Abrir disputa"
        icono="scale"
        onCerrar={() => { if (!disputa.isPending) setDisputando(false); }}
      >
        <div style={{ margin: "14px 0" }}>
          <Note icon="clock">
            Ingresa el ID de un turno en el que participaste. La API comprueba si permite abrir una disputa.
          </Note>
        </div>
        <Input etiqueta="ID del turno" placeholder="UUID del turno" value={idTurno} onChange={e => setIdTurno(e.target.value)} />

        <div className="ilab">
          <Icon name="list" size="s" />
          Motivo
        </div>

        <div className="chips">
          {MOTIVOS.map((m) => (
            <Chip key={m} activo={motivo === m} onClick={() => setMotivo(m)}>
              {m}
            </Chip>
          ))}
        </div>

        <div className="ilab">
          <Icon name="pen" size="s" />
          Descripción
        </div>

        <Textarea
          etiqueta="Descripción de la disputa"
          rows={4}
          maxLength={maxDetalle}
          value={detalle}
          onChange={(e) => setDetalle(e.target.value)}
          placeholder="Cuéntanos qué pasó"
        />

        {disputa.error && <p role="alert">{disputa.error.message}</p>}
        <div className="iact">
          <Button disabled={disputa.isPending} onClick={() => setDisputando(false)}>Cancelar</Button>

          <Button
            variante="dsolid"
            icon="send"
            cargando={disputa.isPending}
            disabled={disputa.isPending || !esIdTurno(idTurno.trim()) || !detalle.trim() || detalle.trim().length > maxDetalle}
            onClick={() => disputa.mutate()}
          >
            Enviar disputa
          </Button>
        </div>
      </Modal>
    </>
  );
}
