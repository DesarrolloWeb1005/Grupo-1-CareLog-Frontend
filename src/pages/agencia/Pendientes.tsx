import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import {
  Avatar,
  Bar,
  Button,
  Card,
  Chip,
  Confirmar,
  Flag,
  IGrid,
  Icon,
  Modal,
  Note,
  PageHeader,
  Textarea,
  Tile,
  useToast,
} from "../../components/ui";
import {
  abrirDisputa,
  liberarPago,
  liquidarDisputa,
  pedirAclaracion,
  usePendientes,
} from "../../servicios/agencia";
import { contarPendientes, tonoPendiente } from "../../lib/pendientes";
import { colorRiesgo, nivelRiesgo, textoRiesgo } from "../../lib/riesgo";
import { dinero } from "../../lib/pagos";
import { calcularReparto } from "../../lib/repartos";
import { PendientesApi } from "./PendientesApi";
import {
  EVIDENCIA_DISPUTA,
  FACTORES_RIESGO,
  RESERVAS,
  TIPOS_PENDIENTE,
  type Pendiente,
  type TipoPendiente,
} from "../../mocks/agencia";

type Filtro = "all" | TipoPendiente;
type MostrarToast = (mensaje: string, icono?: string) => void;

const MOTIVOS_DISPUTA = [
  "Registro incompleto",
  "Incumplimiento de horario",
  "Tareas no realizadas",
  "Problema con el paciente",
  "Otro",
];

export function Pendientes() {
  const toast = useToast();
  const { state } = useLocation() as {
    state: { filtro?: Filtro; id?: string } | null;
  };
  const todos = usePendientes();
  const [filtro, setFiltro] = useState<Filtro>(state?.filtro ?? "all");
  const [elegido, setElegido] = useState<string | undefined>(state?.id);
  const detalleRef = useRef<HTMLDivElement>(null);
  const lista = todos.filter((p) => filtro === "all" || p.tipo === filtro);
  const actual = lista.find((p) => p.id === elegido) ?? lista[0];
  const conteo = contarPendientes(todos);
  const [titulo, icono] = TIPOS_PENDIENTE[filtro];

  useEffect(() => {
    if (state?.id) {
      detalleRef.current?.scrollIntoView({
        block: "start",
      });
    }
  }, [state?.id]);

  const elegir = (id: string) => {
    setElegido(id);

    detalleRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  return (
    <>
      <PageHeader
        title="Pendientes"
        actions={
          <div className="tabs ic" role="tablist">
            {(
              Object.entries(TIPOS_PENDIENTE) as [Filtro, [string, string]][]
            ).map(([clave, [etiqueta, ico]]) => (
              <button
                key={clave}
                type="button"
                role="tab"
                aria-selected={filtro === clave}
                aria-label={etiqueta}
                title={etiqueta}
                onClick={() => {
                  setFiltro(clave);
                  setElegido(undefined);
                }}
              >
                <Icon name={ico} />
              </button>
            ))}
          </div>
        }
      />

      <PendientesApi />
      <p className="sub">Bandeja de ejemplo · sus acciones son simuladas.</p>
      <div className="sh" style={{ marginTop: 4 }}>
        <h2>
          <Icon name={icono} />
          {titulo}
          <Flag>{conteo[filtro === "all" ? "total" : filtro]}</Flag>
        </h2>

        <b>
          {dinero(lista.reduce((suma, pendiente) => suma + pendiente.monto, 0))}
        </b>
      </div>

      {lista.length === 0 ? (
        <Card
          style={{
            textAlign: "center",
            padding: 60,
          }}
        >
          <span className="ti ok">
            <Icon name="check" size="xl" />
          </span>

          <b style={{ display: "block", marginTop: 8 }}>Nada pendiente</b>
        </Card>
      ) : (
        <>
          <IGrid min={260}>
            {lista.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`icard ${p.id === actual?.id ? "sel" : ""}`}
                onClick={() => elegir(p.id)}
              >
                <span className={`ti ${tonoPendiente(p)}`}>
                  <Icon name={p.icono} size="l" />
                </span>

                <span className="grow">
                  <b>{p.titulo}</b>
                  <span className="sub" style={{ display: "block" }}>
                    {p.id} · {p.hace}
                  </span>
                </span>

                <b>{dinero(p.monto)}</b>
              </button>
            ))}
          </IGrid>

          <div
            ref={detalleRef}
            style={{
              scrollMarginTop: 90,
              marginTop: 24,
            }}
          >
            {actual && (
              <Detalle
                key={`${actual.id}-${actual.tipo}`}
                p={actual}
                toast={toast}
              />
            )}
          </div>
        </>
      )}
    </>
  );
}

function Encabezado({ p }: { p: Pendiente }) {
  return (
    <div className="row" style={{ marginBottom: 20 }}>
      <span className={`ti ${tonoPendiente(p)}`}>
        <Icon name={p.icono} size="xl" />
      </span>

      <div className="grow">
        <b style={{ fontSize: "1.25rem" }}>{p.titulo}</b>

        <div className="sub">
          {p.id} · {p.quien} · {p.hace}
        </div>
      </div>

      <Flag tone="warn" icon="lock">
        {dinero(p.monto)}
      </Flag>
    </div>
  );
}

function Detalle({ p, toast }: { p: Pendiente; toast: MostrarToast }) {
  if (p.tipo === "audit") {
    return <Auditoria p={p} toast={toast} />;
  }

  if (p.tipo === "disp") {
    return <Disputa p={p} toast={toast} />;
  }

  return <Riesgo p={p} />;
}

function Auditoria({ p, toast }: { p: Pendiente; toast: MostrarToast }) {
  const [confirmarLiberacion, setConfirmarLiberacion] = useState(false);
  const [modalDisputa, setModalDisputa] = useState(false);
  const [pasoPregunta, setPasoPregunta] = useState<
    "editar" | "confirmar" | null
  >(null);
  const [motivo, setMotivo] = useState(MOTIVOS_DISPUTA[0]);
  const [descripcion, setDescripcion] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const reparto = calcularReparto(p.monto, 100);
  const liberar = async () => {
    if (ocupado) return;
    setOcupado(true);

    try {
      await liberarPago(p.id);
      setConfirmarLiberacion(false);
      toast("Pago liberado correctamente", "check");
    } catch (error) {
      toast(
        error instanceof Error ? error.message : "No se pudo liberar el pago",
        "alert",
      );
    } finally {
      setOcupado(false);
    }
  };

  const enviarDisputa = async () => {
    if (ocupado) return;
    setOcupado(true);

    try {
      await abrirDisputa(p.id, motivo, descripcion);

      setModalDisputa(false);
      toast("Disputa abierta correctamente", "scale");
    } catch (error) {
      toast(
        error instanceof Error ? error.message : "No se pudo abrir la disputa",
        "alert",
      );
    } finally {
      setOcupado(false);
    }
  };

  const enviarPregunta = async () => {
    if (ocupado) return;
    setOcupado(true);

    try {
      await pedirAclaracion(p.id, mensaje);
      setPasoPregunta(null);
      toast("Aclaración enviada al cuidador (demo)", "send");
    } catch (error) {
      toast(
        error instanceof Error
          ? error.message
          : "No se pudo enviar la aclaración",
        "alert",
      );
    } finally {
      setOcupado(false);
    }
  };

  return (
    <Card hi>
      <Encabezado p={p} />

      <div className="split">
        <div>
          <div className="lab">
            <Icon name="pen" size="s" />
            Nota
          </div>

          <div className="tile static">
            {p.nota || "No hay nota registrada."}
          </div>
        </div>

        <div>
          <div className="lab">
            <Icon name="cpu" size="s" />
            Evidencia de IA
          </div>

          {p.ia?.map(([ico, tono, texto]) => (
            <div key={texto} className="li">
              <span className={`ti ${tono}`}>
                <Icon name={ico} size="l" />
              </span>

              <div className="grow">
                <b>{texto}</b>
              </div>
            </div>
          ))}
        </div>
      </div>

      {p.aclaracion && (
        <div style={{ marginTop: 14 }}>
          <Note icon="send">Aclaración solicitada: {p.aclaracion}</Note>
        </div>
      )}

      <div className="issue51-acciones">
        <Button
          variante="danger"
          icon="scale"
          onClick={() => setModalDisputa(true)}
        >
          Disputa
        </Button>

        <Button
          icon="send"
          onClick={() => {
            setMensaje(p.aclaracion ?? "");
            setPasoPregunta("editar");
          }}
        >
          Preguntar
        </Button>

        <Button
          variante="pri"
          icon="check"
          onClick={() => setConfirmarLiberacion(true)}
        >
          Liberar {dinero(p.monto)}
        </Button>
      </div>

      <Modal
        abierto={modalDisputa}
        titulo="Abrir disputa"
        subtitulo={`${p.id} · ${p.quien}`}
        icono="scale"
        onCerrar={() => {
          if (!ocupado) setModalDisputa(false);
        }}
      >
        <div className="issue51-modal-contenido">
          <Note tone="warn" icon="alert">
            La auditoría pasará a la bandeja de disputas. El pago permanecerá
            retenido.
          </Note>

          <div className="lab">
            <Icon name="list" size="s" />
            Motivo
          </div>

          <div className="chips">
            {MOTIVOS_DISPUTA.map((item) => (
              <Chip
                key={item}
                activo={motivo === item}
                onClick={() => setMotivo(item)}
              >
                {item}
              </Chip>
            ))}
          </div>

          <div className="lab">
            <Icon name="pen" size="s" />
            Descripción
          </div>

          <Textarea
            etiqueta="Descripción de la disputa"
            rows={4}
            maxLength={1000}
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            placeholder="Explicá qué sucedió..."
          />

          <div className="sub">
            {descripcion.trim().length}/1000 caracteres. Mínimo 10.
          </div>

          <div className="iact">
            <Button onClick={() => setModalDisputa(false)}>Cancelar</Button>

            <Button
              variante="danger"
              icon="scale"
              cargando={ocupado}
              disabled={descripcion.trim().length < 10}
              onClick={enviarDisputa}
            >
              Abrir disputa
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        abierto={pasoPregunta === "editar"}
        titulo="Pedir aclaración"
        subtitulo={`Mensaje para ${p.quien}`}
        icono="send"
        onCerrar={() => setPasoPregunta(null)}
      >
        <div className="issue51-modal-contenido">
          <div className="lab">
            <Icon name="pen" size="s" />
            Mensaje al cuidador
          </div>

          <Textarea
            etiqueta="Mensaje de aclaración"
            rows={5}
            maxLength={500}
            value={mensaje}
            onChange={(e) => setMensaje(e.target.value)}
            placeholder="Indicá qué información necesitás aclarar..."
          />

          <div className="sub">
            {mensaje.trim().length}/500 caracteres. Mínimo 10.
          </div>

          <div className="iact">
            <Button onClick={() => setPasoPregunta(null)}>Cancelar</Button>

            <Button
              variante="pri"
              icon="send"
              disabled={mensaje.trim().length < 10}
              onClick={() => setPasoPregunta("confirmar")}
            >
              Continuar
            </Button>
          </div>
        </div>
      </Modal>

      <Confirmar
        abierto={pasoPregunta === "confirmar"}
        titulo="Confirmar envío"
        subtitulo={p.quien}
        icono="send"
        textoConfirmar="Enviar aclaración"
        cargando={ocupado}
        onConfirmar={enviarPregunta}
        onCerrar={() => {
          if (!ocupado) setPasoPregunta("editar");
        }}
      >
        <p>¿Enviar este mensaje al cuidador?</p>

        <div className="issue51-mensaje">{mensaje}</div>
      </Confirmar>

      <Confirmar
        abierto={confirmarLiberacion}
        titulo="¿Seguro que querés liberar?"
        subtitulo={`${p.id} · ${p.quien}`}
        icono="check"
        textoConfirmar="Confirmar liberación"
        cargando={ocupado}
        onConfirmar={liberar}
        onCerrar={() => {
          if (!ocupado) setConfirmarLiberacion(false);
        }}
      >
        <div className="sl">
          <span>Destinatario</span>
          <b>{p.quien}</b>
        </div>

        <div className="sl">
          <span>Bruto retenido</span>
          <b>{dinero(reparto.total)}</b>
        </div>

        <div className="sl">
          <span>Comisión (10 %)</span>
          <b>{dinero(reparto.comision)}</b>
        </div>

        <div className="sl tot">
          <span>Neto al cuidador</span>
          <b>{dinero(reparto.netoCuidador)}</b>
        </div>

        <div style={{ marginTop: 14 }}>
          <Note tone="warn" icon="alert">
            Esta operación no se puede deshacer. Confirmá el monto y el
            destinatario antes de liberar el pago.
          </Note>
        </div>
      </Confirmar>
    </Card>
  );
}

function Disputa({ p, toast }: { p: Pendiente; toast: MostrarToast }) {
  const [gestion, setGestion] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [reparto, setReparto] = useState(65);
  const [ocupado, setOcupado] = useState(false);
  const valores = calcularReparto(p.monto, reparto);
  const liquidar = async () => {
    if (ocupado || valores.diferencia !== 0) return;

    setOcupado(true);

    try {
      await liquidarDisputa(p.id, reparto);

      setConfirmar(false);
      setGestion(false);
      toast("Disputa resuelta correctamente", "scale");
    } catch (error) {
      toast(
        error instanceof Error
          ? error.message
          : "No se pudo liquidar la disputa",
        "alert",
      );

      setConfirmar(false);
    } finally {
      setOcupado(false);
    }
  };

  return (
    <Card hi>
      <Encabezado p={p} />

      <Note icon="scale">El pago está retenido hasta resolver la disputa.</Note>

      {p.motivoDisputa && (
        <div style={{ marginTop: 12 }}>
          <b>Motivo: {p.motivoDisputa}</b>
          <p className="sub">{p.descripcionDisputa}</p>
        </div>
      )}

      <div className="issue51-acciones">
        <Button variante="pri" icon="scale" onClick={() => setGestion(true)}>
          Gestionar disputa
        </Button>
      </div>

      <Modal
        abierto={gestion && !confirmar}
        titulo="Gestionar disputa"
        subtitulo={`${p.id} · ${p.quien}`}
        icono="scale"
        onCerrar={() => {
          if (!ocupado) setGestion(false);
        }}
      >
        <div className="issue51-modal-contenido">
          <div className="lab">
            <Icon name="list" size="s" />
            Evidencia
          </div>

          {EVIDENCIA_DISPUTA.map(([ico, tono, texto, detalle]) => (
            <div key={texto} className="li">
              <span className={`ti ${tono}`}>
                <Icon name={ico} size="l" />
              </span>

              <div className="grow">
                <b>{texto}</b>

                {detalle && <div className="sub">{detalle}</div>}
              </div>
            </div>
          ))}

          {p.descripcionDisputa && (
            <div className="issue51-mensaje">{p.descripcionDisputa}</div>
          )}

          <div className="lab">
            <Icon name="scale" size="s" />
            Reparto: {reparto}% cuidador /{100 - reparto}% familia
          </div>

          <input
            className="issue51-slider"
            type="range"
            min={0}
            max={100}
            step={1}
            value={reparto}
            aria-label="Porcentaje al cuidador"
            onChange={(e) => setReparto(Number(e.target.value))}
          />

          <div className="chips">
            {(
              [
                [100, "Cuidador"],
                [67, "Horas"],
                [50, "50/50"],
                [0, "Familia"],
              ] as const
            ).map(([valor, etiqueta]) => (
              <Chip
                key={etiqueta}
                activo={reparto === valor}
                onClick={() => setReparto(valor)}
              >
                {etiqueta}
              </Chip>
            ))}
          </div>

          <div className="g g3">
            <Tile
              icon="award"
              value={dinero(valores.netoCuidador)}
              label="cuidador"
            />

            <Tile
              icon="users"
              value={dinero(valores.familia)}
              label="familia"
              tone="neu"
            />

            <Tile
              icon="dollar"
              value={dinero(valores.comision)}
              label="plataforma"
              tone="neu"
            />
          </div>

          <div className="sub">Fondos retenidos: {dinero(valores.total)}</div>
          <div className="iact">
            <Button onClick={() => setGestion(false)}>Cancelar</Button>

            <Button
              variante="pri"
              icon="check"
              disabled={valores.diferencia !== 0}
              onClick={() => setConfirmar(true)}
            >
              Continuar
            </Button>
          </div>
        </div>
      </Modal>

      <Confirmar
        abierto={confirmar}
        titulo="Confirmar reparto"
        subtitulo={`${p.id} · ${p.quien}`}
        icono="scale"
        textoConfirmar="Liquidar disputa"
        cargando={ocupado}
        onConfirmar={liquidar}
        onCerrar={() => {
          if (!ocupado) setConfirmar(false);
        }}
      >
        <div className="sl">
          <span>Neto al cuidador</span>
          <b>{dinero(valores.netoCuidador)}</b>
        </div>

        <div className="sl">
          <span>Reembolso a familia</span>
          <b>{dinero(valores.familia)}</b>
        </div>

        <div className="sl">
          <span>Comisión del 10 %</span>
          <b>{dinero(valores.comision)}</b>
        </div>

        <div className="sl tot">
          <span>Total</span>
          <b>{dinero(valores.total)}</b>
        </div>

        <Note tone="warn" icon="alert">
          Verificá el reparto. Una vez liquidada, la disputa se eliminará de la
          bandeja simulada y no se podrá deshacer.
        </Note>
      </Confirmar>
    </Card>
  );
}

function Riesgo({ p }: { p: Pendiente }) {
  const puntaje = p.riesgo;
  if (puntaje === undefined) {
    return (
      <Card hi>
        <Encabezado p={p} />
        <Note icon="alert">Puntuación de riesgo no disponible.</Note>
      </Card>
    );
  }

  return (
    <Card hi>
      <Encabezado p={p} />

      <div className="split" style={{ alignItems: "center" }}>
        <div
          className="ring"
          style={{
            background: `conic-gradient(
              ${colorRiesgo(puntaje)} 0 ${puntaje}%,
              var(--sunken) ${puntaje}% 100%
            )`,
          }}
        >
          <div>
            <b style={{ color: textoRiesgo(puntaje) }}>{puntaje}</b>
            <div className="sub">/100 · Riesgo {nivelRiesgo(puntaje)}</div>
          </div>
        </div>

        <div>
          {FACTORES_RIESGO.map(([ico, texto, valor]) => (
            <div key={texto} className="row" style={{ marginBottom: 12 }}>
              <span className="ti neu">
                <Icon name={ico} />
              </span>

              <div className="grow">
                <div className="row between sub">
                  <span>{texto}</span>
                  <span>+{valor}</span>
                </div>

                <Bar value={valor * 3.6} color="var(--text-2)" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="lab" style={{ marginTop: 18 }}>
        <Icon name="users" size="s" />
        Reservas
      </div>

      <IGrid min={240}>
        {RESERVAS.map((reserva) => (
          <div
            key={reserva.iniciales}
            className="tile static"
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              minHeight: 0,
            }}
          >
            <Avatar iniciales={reserva.iniciales} size={38} />

            <div className="grow">
              <b>{reserva.nombre}</b>
              <div className="sub">{reserva.km}</div>
            </div>

            <Flag tone="ok" icon="bell">
              Avisado
            </Flag>
          </div>
        ))}
      </IGrid>
    </Card>
  );
}
