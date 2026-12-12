import { useState } from "react";
import { Button, Input, Modal, Note } from "./ui";
import {
  detectarMarca,
  validarTarjeta,
  type ErroresTarjeta,
  type FormularioTarjeta,
} from "../lib/tarjetas";
import { registrarMetodoPago } from "../servicios/metodosPago";

interface Props {
  abierto: boolean;
  onCerrar: () => void;
  onGuardado: () => void;
}

const VACIO: FormularioTarjeta = {
  numero: "",
  nombre: "",
  vencimiento: "",
  cvv: "",
  predeterminada: true,
};

export function ModalTarjeta({ abierto, onCerrar, onGuardado }: Props) {
  const [datos, setDatos] = useState<FormularioTarjeta>(VACIO);
  const [errores, setErrores] = useState<ErroresTarjeta>({});
  const [ocupado, setOcupado] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState("");

  const actualizar = (
    campo: keyof FormularioTarjeta,
    valor: string | boolean,
  ) => {
    setDatos((actual) => ({ ...actual, [campo]: valor }));
    setErrores((actual) => ({ ...actual, [campo]: undefined }));
  };

  const cerrar = () => {
    if (ocupado) return;

    // Limpia también el CVV y número introducidos en memoria.
    setDatos(VACIO);
    setErrores({});
    setErrorGeneral("");
    onCerrar();
  };

  const guardar = () => {
    const encontrados = validarTarjeta(datos);
    setErrores(encontrados);
    setErrorGeneral("");

    if (Object.keys(encontrados).length > 0) return;

    setOcupado(true);

    try {
      registrarMetodoPago(datos);
      setDatos(VACIO);
      setErrores({});
      onGuardado();
    } catch (e) {
      setErrorGeneral(e instanceof Error ? e.message : "No se pudo guardar.");
    } finally {
      setOcupado(false);
    }
  };

  const marca = detectarMarca(datos.numero);

  return (
    <Modal
      abierto={abierto}
      titulo="Agregar método de pago"
      subtitulo="Tarjeta de demostración"
      icono="wallet"
      onCerrar={cerrar}
    >
      <div className="issue50-form">
        <Note tone="warn" icon="alert">
          Este formulario es una simulación. No ingresés una tarjeta bancaria
          real.
        </Note>

        <label className="issue50-campo">
          <span>Número de tarjeta</span>
          <Input
            etiqueta="Número de tarjeta"
            inputMode="numeric"
            autoComplete="off"
            placeholder="4111 1111 1111 1111"
            value={datos.numero}
            maxLength={23}
            error={errores.numero}
            onChange={(e) =>
              actualizar("numero", e.target.value.replace(/[^\d\s-]/g, ""))
            }
          />
        </label>

        <div className="sub" aria-live="polite">
          Marca detectada: <b>{marca ?? "No identificada"}</b>
        </div>

        <label className="issue50-campo">
          <span>Nombre del titular</span>
          <Input
            etiqueta="Nombre del titular"
            placeholder="Nombre Apellido"
            value={datos.nombre}
            error={errores.nombre}
            maxLength={80}
            onChange={(e) => actualizar("nombre", e.target.value)}
          />
        </label>

        <div className="issue50-dos">
          <label className="issue50-campo">
            <span>Vencimiento</span>
            <Input
              etiqueta="Vencimiento"
              inputMode="numeric"
              placeholder="MM/AA"
              maxLength={7}
              value={datos.vencimiento}
              error={errores.vencimiento}
              onChange={(e) => actualizar("vencimiento", e.target.value)}
            />
          </label>

          <label className="issue50-campo">
            <span>CVV</span>
            <Input
              etiqueta="CVV"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={3}
              placeholder="•••"
              value={datos.cvv}
              error={errores.cvv}
              onChange={(e) =>
                actualizar("cvv", e.target.value.replace(/\D/g, ""))
              }
            />
          </label>
        </div>

        <label className="issue50-check">
          <input
            type="checkbox"
            checked={datos.predeterminada}
            onChange={(e) => actualizar("predeterminada", e.target.checked)}
          />
          Usar como tarjeta predeterminada
        </label>

        {errorGeneral && (
          <Note tone="bad" icon="alert">
            {errorGeneral}
          </Note>
        )}

        <div className="iact">
          <Button onClick={cerrar}>Cancelar</Button>
          <Button
            variante="pri"
            icon="check"
            cargando={ocupado}
            onClick={guardar}
          >
            Guardar tarjeta
          </Button>
        </div>
      </div>
    </Modal>
  );
}
