import { useState } from "react";
import { Button, Confirmar, Input, Modal, Note } from "./ui";
import { dinero } from "../lib/pagos";
import { desglosarRetiro, validarRetiro } from "../lib/retiros";
import { retirar } from "../servicios/turnoEnCurso";

interface Props {
  disponible: number;
  onCerrar: () => void;
  onEnviado: (neto: number) => void;
}

export function ModalRetiro({ disponible, onCerrar, onEnviado }: Props) {
  const [monto, setMonto] = useState(disponible.toFixed(2));
  const [cuenta, setCuenta] = useState("");
  const [error, setError] = useState("");
  const [confirmando, setConfirmando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const numero = Number(monto);
  const desglose = desglosarRetiro(Number.isFinite(numero) ? numero : 0);
  const continuar = () => {
    const problema = validarRetiro(numero, disponible, cuenta);

    if (problema) {
      setError(problema);
      return;
    }
    setError("");
    setConfirmando(true);
  };

  const confirmar = async () => {
    if (ocupado) return;

    setOcupado(true);

    try {
      await retirar(numero, cuenta);
      onEnviado(desglose.neto);
    } catch (e) {
      setConfirmando(false);
      setError(
        e instanceof Error ? e.message : "No se pudo solicitar el retiro.",
      );
    } finally {
      setOcupado(false);
    }
  };

  return (
    <>
      <Modal
        abierto={!confirmando}
        titulo="Retirar ganancias"
        subtitulo="Transferencia simulada"
        icono="wallet"
        onCerrar={onCerrar}
      >
        <div className="issue50-form">
          <div className="sub">
            Disponible: <b>{dinero(disponible)}</b>
          </div>

          <label className="issue50-campo">
            <span>Monto que deseas retirar</span>

            <Input
              etiqueta="Monto del retiro"
              type="number"
              min={0.01}
              max={disponible}
              step="0.01"
              value={monto}
              onChange={(e) => {
                setMonto(e.target.value);
                setError("");
              }}
            />
          </label>

          <label className="issue50-campo">
            <span>Número de cuenta destino</span>

            <Input
              etiqueta="Cuenta bancaria destino"
              inputMode="numeric"
              autoComplete="off"
              placeholder="Ej.: 123456789012"
              value={cuenta}
              maxLength={25}
              onChange={(e) => {
                setCuenta(e.target.value);
                setError("");
              }}
            />
          </label>

          <div className="issue50-desglose">
            <div className="sl">
              <span>Monto solicitado</span>
              <b>{dinero(desglose.monto)}</b>
            </div>

            <div className="sl">
              <span>Comisión simulada (10 %)</span>
              <b>{dinero(desglose.comision)}</b>
            </div>

            <div className="sl tot">
              <span>Neto a recibir</span>
              <b>{dinero(desglose.neto)}</b>
            </div>
          </div>

          {error && (
            <Note tone="bad" icon="alert">
              {error}
            </Note>
          )}

          <div className="iact">
            <Button onClick={onCerrar}>Cancelar</Button>

            <Button variante="pri" icon="check" onClick={continuar}>
              Continuar
            </Button>
          </div>
        </div>
      </Modal>

      <Confirmar
        abierto={confirmando}
        titulo="Confirmar retiro"
        subtitulo="Revisá los datos antes de enviar"
        icono="upload"
        textoConfirmar="Confirmar retiro"
        cargando={ocupado}
        onCerrar={() => {
          if (!ocupado) setConfirmando(false);
        }}
        onConfirmar={confirmar}
      >
        <div className="sl">
          <span>Monto</span>
          <b>{dinero(desglose.monto)}</b>
        </div>

        <div className="sl">
          <span>Comisión (10 %)</span>
          <b>{dinero(desglose.comision)}</b>
        </div>

        <div className="sl tot">
          <span>Neto</span>
          <b>{dinero(desglose.neto)}</b>
        </div>

        <div className="sl">
          <span>Cuenta destino</span>
          <b>•••• {cuenta.replace(/\D/g, "").slice(-4)}</b>
        </div>

        <Note tone="warn" icon="alert">
          Este retiro es una demostración. No se realizará una transferencia
          bancaria real.
        </Note>
      </Confirmar>
    </>
  );
}
