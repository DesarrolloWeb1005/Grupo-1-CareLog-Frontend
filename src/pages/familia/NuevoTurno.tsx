import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { DayPicker } from "react-day-picker";
import { es } from "react-day-picker/locale";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import {
  Button,
  Card,
  Chip,
  Estado,
  Icon,
  Label,
  Modal,
  Note,
  NumberStepper,
  PageHeader,
  Textarea,
  useToast,
} from "../../components/ui";
import { Categorias } from "./componentes";
import { ParaQuien } from "./ParaQuien";
import { listarPersonas, type Persona } from "../../servicios/personas";
import { SelectorUbicacion, type Ubicacion } from "../../components/SelectorUbicacion";
import { crearTurno, explicarConflictoTurno, publicarTurno, type CertificacionApi, type PerfilFamiliaApi } from "../../servicios/turnos";
import { api } from "../../servicios/api";
import { obtenerTurnoApi, type TurnoApi } from "../../servicios/consultas";
import { useConsulta } from "../../lib/useConsulta";
import { fechas } from "../../lib/fechas";
import { ErrorApi } from "../../lib/errores";
import { useFamiliaQuery } from "./useFamiliaQuery";
import { AvisoMetodoPago } from "./AvisoMetodoPago";
import { calcularPago, dinero } from "../../lib/pagos";
import { horarioHonduras, hoyHonduras } from "../../lib/fechaTurno";
import {
  CATEGORIAS,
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

/** Con `?editar=<id>` carga ese borrador antes de mostrar el formulario. */
export function NuevoTurno() {
  const [params] = useSearchParams();
  const id = params.get("editar");
  return id ? <EditarBorrador key={id} id={id} /> : <Formulario />;
}

function EditarBorrador({ id }: { id: string }) {
  const turno = useConsulta(`borrador-${id}`, (signal) => obtenerTurnoApi(id, signal));
  if (turno.isPending || turno.isFetching) return <Estado tipo="cargando" />;
  if (turno.error) return <Estado tipo="error" detalle={turno.error.message} />;
  if (turno.data.ESTADO !== "DRAFT") return <Estado tipo="error" titulo="Este turno ya no es un borrador" />;
  return <Formulario borrador={turno.data} />;
}

function Formulario({ borrador }: { borrador?: TurnoApi }) {
  const navegar = useNavigate();
  const toast = useToast();
  const { state } = useLocation() as {
    state: { tipo?: string } | null;
  };
  const [tipo, setTipo] = useState(borrador?.TITULO ?? state?.tipo ?? "Adulto mayor");
  const [fecha, setFecha] = useState<Date>(() =>
    borrador ? hoyHonduras(new Date(borrador.FECHA_HORA_INICIO)) : hoyHonduras(),
  );
  const [hora, setHora] = useState(borrador ? fechas.hora(borrador.FECHA_HORA_INICIO) : "09:00");
  const [horas, setHoras] = useState(borrador ? Math.round(Number(borrador.HORAS_ESTIMADAS)) : 4);
  const [tareas, setTareas] = useState<TareaTurno[]>(
    borrador
      ? borrador.TAREAS.map((t) => ({ descripcion: t.DESCRIPCION, obligatoria: t.OBLIGATORIA }))
      : TAREAS_INICIALES,
  );
  const [certs, setCerts] = useState<Record<string, boolean>>({});
  const [requiereElevacion, setRequiereElevacion] = useState(borrador?.REQUIERE_ELEVACION ?? false);
  const [bono, setBono] = useState(Number(borrador?.BONO_URGENCIA ?? 0));
  const cliente = useQueryClient();
  const alta = useMutation({ mutationFn: crearTurno });
  const publicarGuardado = useMutation({ mutationFn: publicarTurno });
  const ocupado = alta.isPending || publicarGuardado.isPending;
  const catalogo = useFamiliaQuery("certificaciones", signal => api<CertificacionApi[]>("/certifications", { signal }));
  const perfil = useFamiliaQuery("ubicacion", signal =>
    api<PerfilFamiliaApi>("/profiles/me", { signal }).catch(error => {
      if (error instanceof ErrorApi && error.status === 404) return null;
      throw error;
    }),
  );
  const [elegido, setElegido] = useState<Ubicacion | null>(null);
  // Un borrador conserva su lugar; un turno nuevo parte del domicilio del perfil.
  const origen = borrador ?? perfil.datos;
  const inicial: Ubicacion | null = origen
    ? { direccion: origen.DIRECCION, lat: Number(origen.LATITUD), lng: Number(origen.LONGITUD) }
    : null;
  const ubicacion = elegido ?? inicial;
  const hayDireccion = Boolean(ubicacion?.direccion.trim());
  const personas = useFamiliaQuery("personas", listarPersonas);
  // undefined = sin tocar (un borrador conserva su persona); null = la del perfil.
  const [eleccion, setEleccion] = useState<Persona | null | undefined>(undefined);
  const persona = eleccion !== undefined ? eleccion
    : personas.datos?.find((p) => p.ID_PERSONA === borrador?.ID_PERSONA) ?? null;
  const paciente = persona?.NOMBRE ?? perfil.datos?.NOMBRE_PACIENTE ?? "—";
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
  const elegida = (c: CertificacionApi) =>
    certs[c.ID_CERTIFICACION] ?? borrador?.CERTIFICACIONES.includes(c.NOMBRE) ?? false;
  const certsSeleccionadas = (catalogo.datos ?? []).filter(elegida);
  // Al editar hay que esperar el catálogo para no perder las certificaciones ya elegidas.
  const listo = Boolean(perfil.datos) && hayDireccion && (!borrador || Boolean(catalogo.datos));
  const hayTarea = tareas.length > 0;
  const hayCert = certsSeleccionadas.length > 0;
  const puedePublicar = hayTarea && fechaFutura && listo && !ocupado;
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

  const datos = () => {
    if (!horario) {
      throw new Error("Elegí una hora válida");
    }
    if (!perfil.datos || !ubicacion) throw new Error("Completa tu perfil de familia antes de guardar el turno.");

    return {
      tipo,
      icono: CATEGORIAS.find((c) => c[0] === tipo)![1],
      para: paciente,
      persona,
      editarId: borrador?.ID_TURNO,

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
      perfil: perfil.datos,
      ubicacion,
      requiereElevacion,
    };
  };

  // Guardar borrador o publicar
  const ejecutar = async (publicar: boolean) => {
    if (!fechaFutura) {
      toast("Elegí una fecha y hora futuras", "alert");
      return;
    }

    if (publicar && !hayTarea) {
      toast("Elegí al menos una tarea", "alert");
      return;
    }

    let guardado: string | undefined;
    try {
      const turno = await alta.mutateAsync(datos());
      guardado = turno.id;
      if (publicar) {
        await publicarGuardado.mutateAsync(turno.id);
      }

      toast(
        publicar ? "Turno publicado" : "Borrador guardado",
        publicar ? "send" : "pen",
      );

      navegar("/familia/turnos");
    } catch (error) {
      if (guardado) navegar(`/familia/turnos/${guardado}`);
      toast(explicarConflictoTurno(error), "alert");
    } finally {
      void cliente.invalidateQueries({ queryKey: ["familia"] });
    }
  };

  const chequeos: [boolean, string][] = [
    [fechaFutura, "cal"],
    [hayCert, "award"],
    [hayTarea, "list"],
  ];

  return (
    <>
      <PageHeader title={borrador ? "Editar borrador" : "Nuevo turno"} />
      <AvisoMetodoPago />
      {perfil.cargando && <p role="status">Cargando datos del perfil…</p>}
      {perfil.error && <p role="alert">{perfil.error} <Button sm onClick={perfil.recargar}>Reintentar</Button></p>}
      {!perfil.cargando && !perfil.error && !perfil.datos && (
        <Note tone="warn" icon="pin">Completa tu perfil para establecer la ubicación del turno. <Button sm onClick={() => navegar("/perfil")}>Abrir mi perfil</Button></Note>
      )}
      <Card className="step">
        <div className="stepn">1</div>

        <div className="grow split">
          <ParaQuien titular={perfil.datos?.NOMBRE_PACIENTE ?? "—"} elegida={persona?.ID_PERSONA ?? null} onElegir={setEleccion} />

          <div>
            <Label icon="heart">Tipo de cuidado</Label>

            <Categorias pequeno valor={tipo} onElegir={setTipo} />
          </div>
        </div>
      </Card>

      {ubicacion && inicial && (
        <Card className="step">
          <div className="stepn"><Icon name="pin" size="s" /></div>
          <div className="grow">
            <Label icon="pin">Lugar del turno</Label>
            <SelectorUbicacion valor={ubicacion} inicial={inicial} onCambiar={setElegido} />
          </div>
        </Card>
      )}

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
              Inicio {hora} · Fin {horario.horaFin}{horario.horaFin < hora ? " del día siguiente" : ""}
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
              <Label icon="award">Certificaciones requeridas</Label>
              {catalogo.cargando && <p role="status">Cargando catálogo…</p>}
              {catalogo.error && <p role="alert">{catalogo.error} <Button sm onClick={catalogo.recargar}>Reintentar</Button></p>}
              {catalogo.datos?.length === 0 && <p className="sub">El catálogo está vacío.</p>}
              <div className="chips">
                {catalogo.datos?.map((c) => (
                  <Chip
                    key={c.ID_CERTIFICACION}
                    activo={elegida(c)}
                    icon={elegida(c) ? "check" : undefined}
                    onClick={() =>
                      setCerts((actuales) => ({
                        ...actuales,
                        [c.ID_CERTIFICACION]: !elegida(c),
                      }))
                    }
                  >
                    {c.NOMBRE}
                  </Chip>
                ))}
              </div>
              <label>
                <input type="checkbox" checked={requiereElevacion} onChange={e => setRequiereElevacion(e.target.checked)} />
                Requiere elevar o trasladar a la persona
              </label>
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
          <b>{tipo}</b> para {paciente}
        </div>

        <div className="sub">
          {fechaTexto} · {hora}–{horario?.horaFin ?? "--:--"} · {horas} h
        </div>

        <div className="sub">
          Lugar: {ubicacion?.direccion || "—"}
        </div>

        <div className="sub">
          Certificaciones: {certsSeleccionadas.map(c => c.NOMBRE).join(", ") || "Ninguna"}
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
      </Card>

      <div className="sumbar">
        <div className="row" style={{ gap: 14 }}>
          <span className="ti ok">
            <Icon name="lock" size="l" />
          </span>

          <div>
            <div className="sub">Se retiene al asignarse</div>

            <b style={{ fontSize: "1.5rem" }}>{dinero(pago.bruto)}</b>
            <div className="sub">Neto para el cuidador {dinero(pago.neto)} después del 10 % de comisión</div>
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
            disabled={ocupado || !fechaFutura || !listo}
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
