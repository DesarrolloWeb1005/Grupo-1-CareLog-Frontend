import { useEffect, useId, useRef, useState } from "react";
import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";
import { Button, Modal, Note } from "./ui";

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
    return "Permiso de cámara denegado. Permití el acceso desde el navegador e intentá nuevamente.";
  }

  if (/NotFound|not found|no camera|no video|device/i.test(mensaje)) {
    return "No se encontró ninguna cámara disponible en este dispositivo.";
  }

  if (/NotReadable|in use|could not start/i.test(mensaje)) {
    return "La cámara está ocupada por otra aplicación. Cerrala e intentá nuevamente.";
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

  useEffect(() => {
    onEscaneadoRef.current = onEscaneado;
  }, [onEscaneado]);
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
          <>
            <Note tone="warn" icon="alert">
              {error}
            </Note>

            <Button icon="refresh" onClick={() => setReintento((n) => n + 1)}>
              Reintentar cámara
            </Button>
          </>
        )}

        <Button variante="ghost" onClick={onCerrar}>
          Cancelar
        </Button>
      </div>
    </Modal>
  );
}
