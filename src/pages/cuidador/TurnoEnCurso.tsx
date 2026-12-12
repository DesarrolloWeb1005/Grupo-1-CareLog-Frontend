import { MapaTurnos } from "../../components/MapaTurnos";
import { DOMICILIO_TURNO_DEMO } from "../../mocks/cuidador";
import {
  distanciaMetros,
  desplazarAlNorte,
  type Coordenadas,
} from "../../lib/geo";
import { EscanerQr } from '../../components/EscanerQr';
import { useState } from "react";
import { useNavigate } from "react-router";
import {
  Button,
  Card,
  Chip,
  Flag,
  Icon,
  PageHeader,
  Stats,
  Switch,
  Textarea,
  Tile,
  useToast,
} from "../../components/ui";
import { ModalIncidente } from "../../components/ModalIncidente";
import {
  MAX_NOTA,
  RADIO_METROS,
  VENTANA_MINUTOS,
  cerrarTurno,
  confirmarLlegada,
} from "../../servicios/turnoEnCurso";
import { dinero } from "../../lib/pagos";
import { TAREAS } from "../../mocks/turnos";

const NOTA_CON_MEDICINA =
  "Comió la mitad del almuerzo, tomó la medicina de la presión a las 12:30.";
const NOTA_SIN_MEDICINA = "Ayudé con el baño y caminamos.";

/**
 * Turno en curso: 1) llegada (QR + distancia), 2) tareas, 3) cierre con nota y QR de salida.
 * Steve (S4): GPS real con `navigator.geolocation`, escáner de QR con la cámara,
 * `POST /shifts/check-in` y `POST /shifts/check-out`. Hoy la distancia y los QR se simulan.
 */
export function TurnoEnCurso() {
  const navegar = useNavigate();
  const toast = useToast();
  const [incidente, setIncidente] = useState(false);

  // Paso 1
  const [distanciaSimulada, setDistanciaSimulada] = useState(38);
  const [ubicacionCuidador, setUbicacionCuidador] = useState<Coordenadas>(() =>
    desplazarAlNorte(DOMICILIO_TURNO_DEMO, 38),
  );
  const [fuenteUbicacion, setFuenteUbicacion] = useState<"simulada" | "GPS">(
    "simulada",
  );
  const [minutos] = useState(4);
  const [qrEntrada, setQrEntrada] = useState<string | null>(null);
  const [llego, setLlego] = useState(false);
  const [confirmando, setConfirmando] = useState(false);

  // Paso 2
  const [tareas, setTareas] = useState<Record<string, boolean>>({
    bath: true,
    food: true,
    pill: false,
    walk: false,
  });

  // Paso 3
  const [nota, setNota] = useState("");
  const [conMedicina, setConMedicina] = useState(true);
  const [qrSalida, setQrSalida] = useState<string | null>(null);
  const [escaner, setEscaner] = useState<'entrada' | 'salida' | null>(null);
  const [cerrando, setCerrando] = useState(false);
  const [resultado, setResultado] = useState<{
    enRevision: boolean;
    pagoNeto: number;
  } | null>(null);

  const distancia = distanciaMetros(ubicacionCuidador, DOMICILIO_TURNO_DEMO);
  const dentroRadio = distancia <= RADIO_METROS;
  const dentroVentana = Math.abs(minutos) <= VENTANA_MINUTOS;
  const puedeLlegar = dentroRadio && dentroVentana && Boolean(qrEntrada) && !llego
  const hechas = Object.values(tareas).filter(Boolean).length;
  const hora = new Date(2026, 11, 7, 9, minutos).toTimeString().slice(0, 5);

  const moverSimulacion = (metros: number) => {
    setDistanciaSimulada(metros);

    setUbicacionCuidador(desplazarAlNorte(DOMICILIO_TURNO_DEMO, metros));
    setFuenteUbicacion("simulada");
  };

  const moverMarcador = (posicion: Coordenadas) => {
    setUbicacionCuidador(posicion);

    const metros = distanciaMetros(posicion, DOMICILIO_TURNO_DEMO);

    setDistanciaSimulada(Math.min(300, Math.round(metros)));
    setFuenteUbicacion("simulada");
  };

  const usarGPS = () => {
    if (!navigator.geolocation) {
      moverSimulacion(38);

      toast("GPS no disponible. Usando posición simulada.", "alert");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setUbicacionCuidador({
          lat: coords.latitude,
          lng: coords.longitude,
        });

        setFuenteUbicacion("GPS");
        toast("Ubicación GPS obtenida", "pin");
      },
      () => {
        moverSimulacion(38);
        toast(
          "No se pudo obtener el GPS. Usando UNITEC como referencia.",
          "alert",
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      },
    );
  };

  const llegada = async () => {
    setConfirmando(true);
    try {
      await confirmarLlegada({
        distancia,
        minutos,
        qrToken: qrEntrada ?? '',
      });
      setLlego(true);
      toast("Llegada confirmada", "pin");
    } catch (e) {
      toast(e instanceof Error ? e.message : "No se pudo confirmar", "alert");
    } finally {
      setConfirmando(false);
    }
  };

  const cerrar = async () => {
    setCerrando(true);
    try {
      const r = await cerrarTurno({
        nota,
        conMedicina,
        qrToken: qrSalida ?? '',
        distancia,
      });
      setResultado(r);
      toast("Turno cerrado", "send");
    } catch (e) {
      toast(
        e instanceof Error ? e.message : "No se pudo cerrar el turno",
        "alert",
      );
    } finally {
      setCerrando(false);
    }
  };
  const motivoBloqueo = !nota.trim()
    ? "Escribe la nota"
    : !qrSalida
      ? "Escanea el QR de salida"
      : !dentroRadio
        ? "Estás a más de 100 m"
        : "";

  return (
    <>
      <PageHeader
        title="Turno en curso · Sra. Davis"
        actions={
          <>
            <Button
              icon="phone"
              onClick={() => toast("Llamando a la agencia", "phone")}
            >
              Agencia
            </Button>
            <Button
              variante="danger"
              icon="alert"
              onClick={() => setIncidente(true)}
            >
              Incidente
            </Button>
          </>
        }
      />

      {/* 1 · Llegada */}
      <Card className="step">
        <div className={`stepn ${llego ? "ok" : ""}`}>
          {llego ? <Icon name="check" size="s" /> : "1"}
        </div>
        <div className="grow">
          <div className="ct">
            Llegada
            {llego && (
              <span className="r">
                <Flag tone="ok" icon="check">
                  09:04
                </Flag>
              </span>
            )}
          </div>
          <div className="split" style={{ alignItems: "stretch" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <Stats cols3>
                <Tile
                  icon={dentroRadio ? "check" : "x"}
                  value={`${Math.round(distancia)} m`}
                  label={`≤ ${RADIO_METROS} m`}
                  tone={dentroRadio ? "ok" : "bad"}
                />
                <Tile
                  icon={dentroVentana ? "check" : "x"}
                  value={hora}
                  label={`±${VENTANA_MINUTOS} min`}
                  tone={dentroVentana ? "ok" : "bad"}
                />
                <Tile
                  icon={qrEntrada ? 'check' : 'x'}
                  value="QR"
                  label="código"
                  tone={qrEntrada ? 'ok' : 'bad'}
                />
              </Stats>
              <div style={{ display: "grid", gap: 10 }}>
                <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
                  <Button sm icon="pin" onClick={usarGPS}>
                    Usar mi GPS
                  </Button>

                  <Button sm icon="refresh" onClick={() => moverSimulacion(38)}>
                    Restablecer simulación
                  </Button>
                </div>

                <label className="sub" htmlFor="issue48-distancia-simulada">
                  Mover cuidador simulado: {distanciaSimulada} m
                </label>

                <input
                  id="issue48-distancia-simulada"
                  type="range"
                  min={0}
                  max={300}
                  step={1}
                  value={distanciaSimulada}
                  onChange={(e) => moverSimulacion(Number(e.target.value))}
                  aria-label="Mover posición simulada del cuidador"
                />

                <div className="sub">
                  Fuente: {fuenteUbicacion} · Distancia calculada:{" "}
                  <b>{Math.round(distancia)} m</b>
                </div>

                <div className="sub">
                  {dentroRadio
                    ? "Dentro del rango permitido de 100 m."
                    : "Fuera del rango permitido de 100 m."}
                </div>
              </div>
              {!qrEntrada && !llego && (
                <Button
                  sm
                  icon="camera"
                  onClick={() => setEscaner('entrada')}
                >
                  Escanear QR del cliente
                </Button>
              )}
              <Button
                block
                variante={llego ? undefined : "pri"}
                icon="check"
                disabled={!puedeLlegar}
                cargando={confirmando}
                onClick={llegada}
                style={{ marginTop: "auto" }}
              >
                {llego ? "Confirmada" : "Confirmar llegada"}
              </Button>
              {!llego && !puedeLlegar && (
                <div className="sub">
                  {!dentroRadio
                    ? "Acércate al domicilio (máx. 100 m)."
                    : !dentroVentana
                      ? "Fuera de la ventana de ±15 min."
                      : "Escanea el QR que muestra el cliente."}
                </div>
              )}
            </div>
            <div
              style={{
                flex: 1,
                minWidth: 270,
                overflow: "hidden",
                borderRadius: 16,
              }}
            >
              <MapaTurnos
                pins={[
                  {
                    id: "domicilio-demo",
                    lat: DOMICILIO_TURNO_DEMO.lat,
                    lng: DOMICILIO_TURNO_DEMO.lng,
                    etiqueta: "Casa",
                  },
                ]}
                seleccionado="domicilio-demo"
                centroRadio={DOMICILIO_TURNO_DEMO}
                ubicacionCuidador={ubicacionCuidador}
                onMoverCuidador={moverMarcador}
                radioKm={RADIO_METROS / 1000}
                alto={300}
                zoom={18}
              />

              <p className="sub" style={{ marginTop: 8 }}>
                El círculo marca 100 m alrededor del domicilio. Podés arrastrar
                el marcador del cuidador.
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* 2 · Tareas */}
      <Card className="step">
        <div className="stepn">2</div>
        <div className="grow">
          <div className="ct">
            Tareas<span className="r sub">{hechas}/4</span>
          </div>
          <div className="split" style={{ alignItems: "center" }}>
            <div
              className="ring"
              style={{
                background:
                  "conic-gradient(var(--acc) 0 55%,var(--sunken) 55% 100%)",
              }}
            >
              <div>
                <b>1:52</b>
                <div className="sub">restante</div>
              </div>
            </div>
            <div>
              {Object.entries(TAREAS).map(([k, [icono, etiqueta]]) => (
                <div
                  key={k}
                  className="li click"
                  role="checkbox"
                  aria-checked={tareas[k]}
                  tabIndex={0}
                  onClick={() => setTareas((t) => ({ ...t, [k]: !t[k] }))}
                  onKeyDown={(e) =>
                    (e.key === " " || e.key === "Enter") &&
                    setTareas((t) => ({ ...t, [k]: !t[k] }))
                  }
                >
                  <span
                    className={`ti ${tareas[k] ? "ok" : k === "pill" ? "warn" : "neu"}`}
                    style={{ width: 30, display: "grid", placeItems: "center" }}
                  >
                    <Icon name={tareas[k] ? "check" : icono} size="l" />
                  </span>
                  <b
                    className="grow"
                    style={
                      tareas[k]
                        ? {
                            textDecoration: "line-through",
                            color: "var(--mute)",
                          }
                        : undefined
                    }
                  >
                    {etiqueta}
                  </b>
                  {k === "pill" && <Flag tone="warn">12:30</Flag>}
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* 3 · Cierre */}
      <Card className="step">
        <div className="stepn">3</div>
        <div className="grow">
          <div className="ct">Cierre</div>
          {resultado ? (
            <div className="split" style={{ alignItems: "center" }}>
              <div className="center">
                <span className={`ti ${resultado.enRevision ? "warn" : "ok"}`}>
                  <Icon
                    name={resultado.enRevision ? "alert" : "check"}
                    size="xl"
                  />
                </span>
                <h2
                  style={{
                    fontFamily: "var(--f-display)",
                    fontWeight: 500,
                    margin: "8px 0 0",
                  }}
                >
                  {resultado.enRevision ? "En revisión" : "¡Listo!"}
                </h2>
                <p className="sub">
                  {resultado.enRevision
                    ? "La agencia revisa la nota antes de liberar el pago."
                    : "Tu pago se libera en 24 h si no hay disputas."}
                </p>
                <Button sm onClick={() => setResultado(null)}>
                  Volver
                </Button>
              </div>
              <div className="g g2" style={{ gap: 10 }}>
                <Tile
                  icon="pill"
                  value={conMedicina ? "12:30" : "—"}
                  label="medicina"
                  tone={conMedicina ? "ok" : "warn"}
                />
                <Tile icon="alert" value="1" label="riesgo" tone="warn" />
                <Tile
                  icon="heart"
                  value="—"
                  label="signos vitales"
                  tone="neu"
                />
                <Tile icon="smile" value="7/10" label="ánimo" />
                <Tile
                  icon="dollar"
                  value={dinero(resultado.pagoNeto)}
                  label="para ti"
                />
                <Tile
                  icon="clock"
                  value={conMedicina ? "mar 13:02" : "—"}
                  label="se paga"
                  tone="neu"
                />
              </div>
              <Button variante="ghost" onClick={() => navegar("/cuidador/hoy")}>
                Ir a Hoy
              </Button>
            </div>
          ) : (
            <div className="split" style={{ alignItems: "center" }}>
              <div className="center">
                <span className="ti neu" aria-hidden="true">
                  <Icon name="pen" size="xl" />
                </span>
                <div className="sub" style={{ marginTop: 14 }}>
                  Escribe cómo fue el turno
                </div>
              </div>
              <div>
                <Textarea
                  etiqueta="Nota del turno"
                  value={nota}
                  maxLength={MAX_NOTA}
                  onChange={(e) => setNota(e.target.value)}
                  placeholder="¿Cómo estuvo el turno? Medicinas, ánimo, algo importante…"
                />
                <div
                  className="sub"
                  style={{ textAlign: "right" }}
                  aria-live="polite"
                >
                  {nota.length.toLocaleString("es")}/
                  {MAX_NOTA.toLocaleString("es")}
                </div>
                <div className="chips" style={{ margin: "10px 0 14px" }}>
                  <Chip
                    activo={false}
                    icon="pill"
                    onClick={() => {
                      setNota(NOTA_CON_MEDICINA);
                      setConMedicina(true);
                    }}
                  >
                    Con medicina
                  </Chip>
                  <Chip
                    activo={false}
                    icon="x"
                    onClick={() => {
                      setNota(NOTA_SIN_MEDICINA);
                      setConMedicina(false);
                    }}
                  >
                    Sin medicina
                  </Chip>
                </div>
                <div className="irow" style={{ paddingTop: 0 }}>
                  <span className="grow">
                    <Icon name="pill" size="s" />
                    Medicina administrada
                  </span>
                  <Switch
                    activo={conMedicina}
                    onChange={setConMedicina}
                    etiqueta="Medicina administrada"
                  />
                </div>
                <div className="irow">
                  <span className="grow">
                    <Icon name="qr" size="s" />
                    QR de salida
                  </span>
                  {qrSalida ? (
                    <Flag tone="ok" icon="check">
                      Leído
                    </Flag>
                  ) : (
                    <Button
                      sm
                      icon="camera"
                      onClick={() => setEscaner('salida')}
                    >
                      Escanear
                    </Button>
                  )}
                </div>
                <Button
                  variante="pri"
                  block
                  icon="send"
                  cargando={cerrando}
                  disabled={!!motivoBloqueo}
                  onClick={cerrar}
                  style={{ marginTop: 10 }}
                >
                  Enviar y cerrar
                </Button>
                {motivoBloqueo && (
                  <div
                    className="sub"
                    style={{ textAlign: "center", marginTop: 6 }}
                  >
                    {motivoBloqueo}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </Card>

      <ModalIncidente
        abierto={incidente}
        onCerrar={() => setIncidente(false)}
        turno="SH-1042"
      />
      <EscanerQr
        abierto={escaner !== null}
        titulo={
          escaner === 'salida'
            ? 'Escanear QR de salida'
            : 'Escanear QR de entrada'
        }
        onCerrar={() => setEscaner(null)}
        onEscaneado={(token) => {
          if (escaner === 'entrada') {
            setQrEntrada(token)
          }

          if (escaner === 'salida') {
            setQrSalida(token)
          }

          toast('Código QR capturado', 'qr')
          setEscaner(null)
        }}
      />
    </>
  );
}
