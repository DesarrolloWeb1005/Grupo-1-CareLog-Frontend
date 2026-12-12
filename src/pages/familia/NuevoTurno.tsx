import { useState } from "react";
import { DayPicker } from "react-day-picker";
import { es } from "react-day-picker/locale";
import { useLocation, useNavigate } from "react-router";
import {
  Button,
  Card,
  Chip,
  Icon,
  Label,
  Modal,
  Note,
  NumberStepper,
  PageHeader,
  Tabs,
  Textarea,
  useToast,
} from "../../components/ui";
import { Categorias } from "./componentes";
import { crearTurno, publicarTurno } from "../../servicios/turnos";
import { calcularPago, dinero } from "../../lib/pagos";
import { horarioHonduras, hoyHonduras } from "../../lib/fechaTurno";
import {
  CATEGORIAS,
  CERTIFICACIONES,
  TARIFA_POR_TIPO,
  TAREAS,
  type TareaTurno,
} from "../../mocks/turnos";

const URGENCIAS: [number, string][] = [
  [0, "Normal"],
  [100, `48 h · +${dinero(100)}`],
  [250, `12 h · +${dinero(250)}`],
];

const TAREAS_INICIALES: TareaTurno[] = Object.values(TAREAS).map(
  ([, descripcion]) => ({
    descripcion,
    obligatoria: true,
  }),
);

export function NuevoTurno() {
  const navegar = useNavigate();
  const toast = useToast();
  const { state } = useLocation() as {
    state: { tipo?: string } | null;
  };
  const [para, setPara] = useState("Mamá");
  const [tipo, setTipo] = useState(state?.tipo ?? "Adulto mayor");
  const [fecha, setFecha] = useState<Date>(() => hoyHonduras());
  const [hora, setHora] = useState("09:00");
  const [horas, setHoras] = useState(4);
  const [tareas, setTareas] = useState<TareaTurno[]>(TAREAS_INICIALES);
  const [certs, setCerts] = useState<Record<string, boolean>>({
    "RCP / BLS": true,
    Medicamentos: true,
    Traslado: false,
  });
  const [bono, setBono] = useState(0);
  const [ocupado, setOcupado] = useState(false);
  const [modalTarea, setModalTarea] = useState(false);
  const [descripcionTarea, setDescripcionTarea] = useState("");
  const [obligatoria, setObligatoria] = useState(true);
  const [errorTarea, setErrorTarea] = useState("");
  const hoy = hoyHonduras();
  const horario = /^([01]\d|2[0-3]):[0-5]\d$/.test(hora)
    ? horarioHonduras(fecha, hora, horas)
    : null;
  const fechaFutura = Boolean(
    horario && new Date(horario.inicioISO).getTime() > Date.now(),
  );
  const fechaTexto = fecha.toLocaleDateString("es-HN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const certsSeleccionadas = CERTIFICACIONES.filter((c) => certs[c]);
  const hayTarea = tareas.length > 0;
  const hayCert = certsSeleccionadas.length > 0;
  const puedePublicar = hayTarea && hayCert && fechaFutura && !ocupado;
  const pago = calcularPago({
    tarifa: TARIFA_POR_TIPO[tipo],
    horas,
    bono,
  });

  const alternarTarea = (descripcion: string) => {
    setTareas((actuales) =>
      actuales.some((t) => t.descripcion === descripcion)
        ? actuales.filter((t) => t.descripcion !== descripcion)
        : [...actuales, { descripcion, obligatoria: true }],
    );
  };

  const agregarTarea = () => {
    const descripcion = descripcionTarea.trim();

    if (!descripcion || descripcion.length > 120) {
      setErrorTarea("Escribí una descripción de entre 1 y 120 caracteres.");
      return;
    }

    const duplicada = tareas.some(
      (t) =>
        t.descripcion.toLocaleLowerCase("es") ===
        descripcion.toLocaleLowerCase("es"),
    );

    if (duplicada) {
      setErrorTarea("Esta tarea ya fue agregada.");
      return;
    }

    setTareas((actuales) => [...actuales, { descripcion, obligatoria }]);
    setDescripcionTarea("");
    setObligatoria(true);
    setErrorTarea("");
    setModalTarea(false);
  };

  // Datos listos para el servicio simulado y la futura API
  const datos = () => {
    if (!horario) {
      throw new Error("Elegí una hora válida");
    }

    return {
      tipo,
      icono: CATEGORIAS.find((c) => c[0] === tipo)![1],
      para,

      diaSemana: fecha
        .toLocaleDateString("es-HN", {
          weekday: "short",
        })
        .replace(".", ""),

      dia: String(fecha.getDate()),
      mes: fecha
        .toLocaleDateString("es-HN", {
          month: "short",
        })
        .replace(".", ""),

      inicio: hora,
      horas,
      tarifa: TARIFA_POR_TIPO[tipo],
      bono,
      inicioISO: horario.inicioISO,
      finISO: horario.finISO,
      tareas: tareas.map((t) => ({ ...t })),
      certificaciones: [...certsSeleccionadas],
    };
  };

  // Guardar borrador o publicar
  const ejecutar = async (publicar: boolean) => {
    if (!fechaFutura) {
      toast("Elegí una fecha y hora futuras", "alert");
      return;
    }

    if (publicar && (!hayTarea || !hayCert)) {
      toast("Elegí al menos una tarea y una certificación", "alert");
      return;
    }

    setOcupado(true);
    try {
      const turno = await crearTurno(datos());

      if (publicar) {
        await publicarTurno(turno.id);
      }

      toast(
        publicar ? "Turno publicado" : "Borrador guardado",
        publicar ? "send" : "pen",
      );

      navegar("/familia/turnos");
    } catch (error) {
      toast(
        error instanceof Error ? error.message : "No se pudo guardar el turno",
        "alert",
      );
    } finally {
      setOcupado(false);
    }
  };

  const chequeos: [boolean, string][] = [
    [fechaFutura, "cal"],
    [hayCert, "award"],
    [hayTarea, "list"],
    [true, "wallet"],
  ];

  return (
    <>
      <PageHeader title="Nuevo turno" />
      <Card className="step">
        <div className="stepn">1</div>

        <div className="grow split">
          <div>
            <Label icon="user">Para quién</Label>
            <Tabs
              valor={para}
              onChange={setPara}
              opciones={[
                {
                  valor: "Mamá",
                  etiqueta: "Mamá",
                  icon: "user",
                },
                {
                  valor: "Papá",
                  etiqueta: "Papá",
                  icon: "user",
                },
              ]}
            />
          </div>

          <div>
            <Label icon="heart">Tipo de cuidado</Label>

            <Categorias pequeno valor={tipo} onElegir={setTipo} />
          </div>
        </div>
      </Card>

      <Card className="step">
        <div className="stepn">2</div>
        <div className="grow">
          <Label icon="cal">Fecha del turno</Label>
          <div className="issue49-calendario">
            <DayPicker
              mode="single"
              locale={es}
              weekStartsOn={1}
              selected={fecha}
              onSelect={(nueva) => {
                if (nueva) setFecha(nueva);
              }}
              disabled={{ before: hoy }}
              startMonth={new Date(hoy.getFullYear(), hoy.getMonth(), 1)}
              showOutsideDays
              fixedWeeks
              aria-label="Seleccioná el día del turno"
            />
          </div>
          <p className="sub" style={{ marginTop: 10 }}>
            Seleccionado: {fechaTexto}
          </p>
          <div className="split" style={{ marginTop: 20 }}>
            <div>
              <Label icon="clock">Hora de inicio (Honduras)</Label>
              <input
                className="issue49-hora"
                type="time"
                value={hora}
                step={60}
                aria-label="Hora de inicio"
                onChange={(e) => setHora(e.target.value)}
              />

              <div className="sub" style={{ marginTop: 6 }}>
                Podés elegir cualquier hora y minuto.
              </div>
            </div>

            <div>
              <Label icon="clock">Duración</Label>

              <NumberStepper
                valor={horas}
                onChange={setHoras}
                min={1}
                max={12}
                sufijo=" h"
                etiqueta="Duración en horas"
              />
            </div>
          </div>

          {horario && (
            <p className="sub" style={{ marginTop: 12 }}>
              Inicio: {hora} · Fin: {horario.horaFin}
              <span style={{ display: "block" }}>
                UTC: {horario.inicioISO} → {horario.finISO}
              </span>
            </p>
          )}

          {!fechaFutura && (
            <div style={{ marginTop: 10 }}>
              <Note tone="warn" icon="alert">
                La fecha y hora de inicio deben ser futuras.
              </Note>
            </div>
          )}
        </div>
      </Card>

      <Card className="step">
        <div className="stepn">3</div>
        <div className="grow">
          <Label icon="list">Tareas</Label>
          <div
            className="row"
            style={{
              gap: 10,
              flexWrap: "wrap",
            }}
          >
            {Object.entries(TAREAS).map(([clave, [icono, etiqueta]]) => (
              <button
                key={clave}
                type="button"
                className={`btnv ${
                  tareas.some((t) => t.descripcion === etiqueta) ? "on" : ""
                }`}
                aria-pressed={tareas.some((t) => t.descripcion === etiqueta)}
                onClick={() => alternarTarea(etiqueta)}
              >
                <Icon name={icono} size="l" />

                {etiqueta}
              </button>
            ))}

            <button
              type="button"
              className="btnv issue49-agregar"
              onClick={() => setModalTarea(true)}
            >
              <Icon name="plus" size="l" />+ Agregar tarea
            </button>
          </div>

          <div className="issue49-lista" aria-label="Tareas seleccionadas">
            {tareas.map((t, indice) => (
              <button
                key={`${t.descripcion}-${indice}`}
                type="button"
                className="issue49-tarea"
                onClick={() =>
                  setTareas((actuales) =>
                    actuales.filter((_, i) => i !== indice),
                  )
                }
                aria-label={`Quitar ${t.descripcion}`}
                title="Quitar tarea"
              >
                <span>{t.descripcion}</span>
                <small>{t.obligatoria ? "Obligatoria" : "Opcional"}</small>
                <Icon name="x" size="s" />
              </button>
            ))}
          </div>

          <p className="sub" style={{ marginTop: 8 }}>
            {tareas.length} tarea(s) seleccionada(s). Podés agregar todas las
            que necesités.
          </p>

          {tareas.some(
            (t) => t.descripcion === "Medicina" && t.obligatoria,
          ) && (
            <div style={{ marginTop: 12 }}>
              <Note tone="warn" icon="pill">
                Medicina obligatoria: sin registro, el pago se retiene.
              </Note>
            </div>
          )}

          <div className="split" style={{ marginTop: 20 }}>
            <div>
              <Label icon="award">Certificaciones</Label>
              <div className="chips">
                {CERTIFICACIONES.map((c) => (
                  <Chip
                    key={c}
                    activo={Boolean(certs[c])}
                    icon={certs[c] ? "check" : undefined}
                    onClick={() =>
                      setCerts((actuales) => ({
                        ...actuales,
                        [c]: !actuales[c],
                      }))
                    }
                  >
                    {c}
                  </Chip>
                ))}
              </div>
            </div>
            <div>
              <Label icon="bolt">Urgencia</Label>

              <div className="chips">
                {URGENCIAS.map(([valor, etiqueta]) => (
                  <Chip
                    key={valor}
                    activo={bono === valor}
                    onClick={() => setBono(valor)}
                  >
                    {etiqueta}
                  </Chip>
                ))}
              </div>
            </div>
          </div>
        </div>
      </Card>
      <Card className="issue49-resumen">
        <Label icon="check">Resumen del turno</Label>

        <div>
          <b>{tipo}</b> para {para}
        </div>

        <div className="sub">
          {fechaTexto} · {hora}–{horario?.horaFin ?? "--:--"} · {horas} h
        </div>

        <div className="sub">
          Certificaciones: {certsSeleccionadas.join(", ") || "Ninguna"}
        </div>

        <div style={{ marginTop: 10 }}>
          <b>Tareas ({tareas.length})</b>
        </div>

        <ul className="issue49-tareas-detalle">
          {tareas.map((t, indice) => (
            <li key={`${t.descripcion}-${indice}`}>
              {t.descripcion} — {t.obligatoria ? "Obligatoria" : "Opcional"}
            </li>
          ))}
        </ul>
        {!hayTarea && <p className="sub">Agregá al menos una tarea.</p>}
        {!hayCert && <p className="sub">Elegí al menos una certificación.</p>}
      </Card>

      <div className="sumbar">
        <div className="row" style={{ gap: 14 }}>
          <span className="ti ok">
            <Icon name="lock" size="l" />
          </span>

          <div>
            <div className="sub">Se retiene al asignarse</div>

            <b style={{ fontSize: "1.5rem" }}>{dinero(pago.bruto)}</b>
          </div>
        </div>
        <div className="row sub" style={{ gap: 14 }}>
          {chequeos.map(([ok, icono]) => (
            <span
              key={icono}
              className="row"
              style={{ gap: 4 }}
              title={ok ? "Listo" : "Falta"}
            >
              <span className={`ti ${ok ? "ok" : "bad"}`}>
                <Icon name={ok ? "check" : "x"} size="s" />
              </span>

              <Icon name={icono} size="s" />
            </span>
          ))}
        </div>
        <div className="row">
          <Button
            variante="ghost"
            disabled={ocupado || !fechaFutura}
            onClick={() => void ejecutar(false)}
          >
            Guardar
          </Button>

          <Button
            variante="pri"
            icon="send"
            cargando={ocupado}
            disabled={!puedePublicar}
            onClick={() => void ejecutar(true)}
          >
            Publicar
          </Button>
        </div>
      </div>
      <Modal
        abierto={modalTarea}
        titulo="Agregar tarea"
        icono="list"
        onCerrar={() => {
          setModalTarea(false);
          setErrorTarea("");
        }}
      >
        <div style={{ marginTop: 16 }}>
          <Label icon="pen">Descripción</Label>

          <Textarea
            etiqueta="Descripción de la nueva tarea"
            value={descripcionTarea}
            maxLength={120}
            rows={3}
            placeholder="Ej.: acompañar a la consulta médica"
            onChange={(e) => {
              setDescripcionTarea(e.target.value);
              setErrorTarea("");
            }}
          />

          <div className="row between" style={{ marginTop: 6 }}>
            <span className="sub">Máximo 120 caracteres</span>

            <span className="sub">{descripcionTarea.length}/120</span>
          </div>

          {errorTarea && (
            <p className="issue49-error" role="alert">
              {errorTarea}
            </p>
          )}

          <label className="issue49-check">
            <input
              type="checkbox"
              checked={obligatoria}
              onChange={(e) => setObligatoria(e.target.checked)}
            />
            Tarea obligatoria
          </label>

          <div
            className="row"
            style={{
              justifyContent: "flex-end",
              marginTop: 18,
            }}
          >
            <Button
              onClick={() => {
                setModalTarea(false);
                setErrorTarea("");
              }}
            >
              Cancelar
            </Button>

            <Button variante="pri" icon="plus" onClick={agregarTarea}>
              Agregar tarea
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
