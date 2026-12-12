import { describe, expect, it } from "vitest";
import { confirmarLlegada, cerrarTurno } from "./turnoEnCurso";

describe("Validación de QR del turno", () => {
  it("rechaza una llegada sin token QR", async () => {
    await expect(
      confirmarLlegada({
        distancia: 50,
        minutos: 4,
        qrToken: "",
      }),
    ).rejects.toThrow("Falta escanear el QR");
  });

  it("rechaza un cierre sin token QR", async () => {
    await expect(
      cerrarTurno({
        nota: "El paciente comió y tomó su medicina.",
        conMedicina: true,
        distancia: 50,
        qrToken: "",
      }),
    ).rejects.toThrow("Falta escanear el QR");
  });
});
