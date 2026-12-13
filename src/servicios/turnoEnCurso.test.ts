import { describe, expect, it } from "vitest";
import { confirmarLlegada, cerrarTurno, mensajeVerificacion } from "./turnoEnCurso";
import { ErrorApi } from "../lib/errores";

const turno = {
  id: "7182a2c0-d7df-4ccd-8dab-5401a420d702",
  ubicacion: { lat: 14, lng: -87 },
  distancia: 50,
  qrToken: "qr-de-prueba",
};

describe("Validación de QR del turno", () => {
  it("rechaza una llegada sin token QR", async () => {
    await expect(
      confirmarLlegada({
        ...turno,
        minutos: 4,
        qrToken: "",
      }),
    ).rejects.toThrow("Falta escanear el QR");
  });

  it("rechaza un cierre sin token QR", async () => {
    await expect(
      cerrarTurno({
        nota: "El paciente comió y tomó su medicina.",
        ...turno,
        qrToken: "",
      }),
    ).rejects.toThrow("Falta escanear el QR");
  });

  it("bloquea el check-in fuera del radio y de la ventana", async () => {
    await expect(confirmarLlegada({ ...turno, distancia: 101, minutos: 0 })).rejects.toThrow("100 m");
    await expect(confirmarLlegada({ ...turno, minutos: -16 })).rejects.toThrow("±15 min");
    await expect(confirmarLlegada({ ...turno, minutos: 16 })).rejects.toThrow("±15 min");
  });

  it("distingue QR inválido de un QR usado", () => {
    expect(mensajeVerificacion(new ErrorApi(403, "Firma QR inválida"))).toContain("QR o permiso inválido");
    expect(mensajeVerificacion(new ErrorApi(409, "Token QR ya utilizado"))).toContain("El QR ya se usó");
  });
});
