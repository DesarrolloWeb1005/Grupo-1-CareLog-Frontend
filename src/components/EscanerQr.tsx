import { useEffect, useId, useRef, useState } from "react";
import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";
import { Button, Modal, Note } from "./ui";
import { leerQrDeImagen } from "../lib/leerQr";

interface EscanerQrProps {
  abierto: boolean;
  titulo: string;
  onCerrar: () => void;
  onEscaneado: (token: string) => void;
}

function mensajeCamara(error: unknown): string {
  const mensaje =
    error instanceof Error ? `${error.name}: ${error.message}` : String(error);

  if (/NotAllowed|PermissionDenied|denied|permission/i.test(mensaje)) {
    return "El navegador tiene bloqueada la cámara. Tocá el ícono junto a la dirección, permití la cámara y reintentá.";
  }

  // Antes que "no encontrada": el error de cámara ocupada también menciona "device".
  if (/NotReadable|in use|could not start/i.test(mensaje)) {
    return "La cámara está ocupada por otra aplicación o pestaña. Cerrala e intentá nuevamente.";
  }

  if (/NotFound|not found|no camera|no video/i.test(mensaje)) {
    return "No se encontró ninguna cámara disponible en este dispositivo.";
  }

  return "No se pudo iniciar la cámara. Revisá los permisos y volvé a intentar.";
}

export function EscanerQr({
  abierto,
  titulo,
  onCerrar,
  onEscaneado,
}: EscanerQrProps) {
  const id = useId().replace(/:/g, "");
  const [error, setError] = useState<string | null>(null);
  const [reintento, setReintento] = useState(0);
  const [estado, setEstado] = useState("Preparando cámara...");
  const onEscaneadoRef = useRef(onEscaneado);
  const archivoRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    onEscaneadoRef.current = onEscaneado;
  }, [onEscaneado]);
  const leerImagen = async (archivo: File | undefined) => {
    if (!archivo) return;
    const lector = new Html5Qrcode(`${id}-imagen`);
    try {
      onEscaneadoRef.current((await leerQrDeImagen(lector, archivo)).trim());
    } catch {
      setError("No se encontró un código QR en esa imagen. Probá con una captura más nítida.");
    }
  };
  const limpiezaPendiente = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    if (!abierto) return;
    let cancelado = false;
    let leido = false;
    let escaner: Html5Qrcode | null = null;

    setError(null);
    setEstado("Solicitando permiso para usar la cámara...");

    const inicio = limpiezaPendiente.current.then(async () => {
      if (cancelado) return;

      if (!window.isSecureContext) {
        setError(
          "La cámara requiere HTTPS o localhost. Abrí CareLog desde un origen seguro.",
        );
        return;
      }

      if (!navigator.mediaDevices?.getUserMedia) {
        setError("Este navegador no permite acceder a la cámara.");
        return;
      }

      escaner = new Html5Qrcode(id, {
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        verbose: false,
      });

      try {
        await escaner.start(
          { facingMode: "environment" },
          {
            fps: 10,
            // El código es denso: con los 640×480 por defecto la cámara no distingue los módulos.
            videoConstraints: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
          },
          (texto) => {
            if (cancelado || leido || !texto.trim()) return;
            leido = true;
            onEscaneadoRef.current(texto.trim());
          },
          () => {},
        );

        if (!cancelado) {
          setEstado("Apuntá la cámara hacia el código QR.");
        }
      } catch (e) {
        if (!cancelado) {
          setError(mensajeCamara(e));
        }
      }
    });

    return () => {
      cancelado = true;

      limpiezaPendiente.current = inicio.then(async () => {
        if (!escaner) return;

        try {
          await escaner.stop();
        } catch {}

        try {
          escaner.clear();
        } catch {}
      });
    };
  }, [abierto, id, reintento]);

  return (
    <Modal
      abierto={abierto}
      titulo={titulo}
      subtitulo="Escaneo mediante cámara"
      icono="qr"
      onCerrar={onCerrar}
    >
      <div className="issue52-escaner">
        <p className="sub">
          Colocá el código QR dentro del recuadro. La lectura es automática.
        </p>

        <div
          id={id}
          className="issue52-lector"
          aria-label="Vista de cámara para escanear QR"
        />

        {!error && (
          <p className="sub" role="status">
            {estado}
          </p>
        )}

        {error && (
          <Note tone="warn" icon="alert">
            {error}
          </Note>
        )}

        <div className="escaner-subida">
          <span className="sub">¿No puedes usar la cámara?</span>
          <Button sm icon="upload" onClick={() => archivoRef.current?.click()}>
            Subir imagen del QR
          </Button>
          <input
            ref={archivoRef}
            type="file"
            accept="image/*"
            aria-label="Subir imagen del QR"
            onChange={(e) => {
              void leerImagen(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>
        <div id={`${id}-imagen`} hidden />

        <div className="iact" style={error ? undefined : { gridTemplateColumns: "1fr" }}>
          <Button onClick={onCerrar}>Cancelar</Button>
          {error && (
            <Button variante="pri" icon="refresh" onClick={() => setReintento((n) => n + 1)}>
              Reintentar cámara
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
