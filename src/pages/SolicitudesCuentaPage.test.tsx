import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SolicitudesCuentaPage from "./SolicitudesCuentaPage";
import {
  aprobarSolicitudCuenta,
  listarSolicitudesCuenta,
  rechazarSolicitudCuenta,
  type SolicitudCuenta,
} from "../api/portal";

vi.mock("../api/portal", () => ({
  listarSolicitudesCuenta: vi.fn(),
  aprobarSolicitudCuenta: vi.fn(),
  rechazarSolicitudCuenta: vi.fn(),
}));

const lucia: SolicitudCuenta = {
  id: 5,
  nombre: "Lucía Mendoza",
  correo: "lucia.m@ejemplo.com",
  metodo: "GOOGLE",
  estado: "PENDIENTE",
  creada_en: "2026-12-08T16:30:00Z",
  revisada_en: null,
  revisada_por_nombre: null,
  motivo: "",
  ficha_existente: { id: 9, nombre: "Lucía M.", telefono: "0991112223" },
};
const pedro: SolicitudCuenta = {
  ...lucia,
  id: 6,
  nombre: "Pedro Ficticio",
  correo: "pedro@ejemplo.com",
  metodo: "CORREO",
  ficha_existente: null,
};

describe("SolicitudesCuentaPage (recepción aprueba cuentas nuevas)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(listarSolicitudesCuenta).mockResolvedValue({
      count: 2,
      next: null,
      previous: null,
      results: [lucia, pedro],
      pendientes: 2,
    });
  });

  it("muestra las cuentas pendientes con la ficha a la que se unirán", async () => {
    render(<SolicitudesCuentaPage />);
    expect(
      await screen.findByText("Tienes 2 cuentas esperando tu aprobación."),
    ).toBeInTheDocument();
    expect(listarSolicitudesCuenta).toHaveBeenCalledWith("PENDIENTE");
    expect(screen.getByText(/Se registró con Google/)).toBeInTheDocument();
    expect(
      screen.getByText(/Ficha del taller con este correo: Lucía M\./),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/al aprobar se crea una ficha nueva/),
    ).toBeInTheDocument();
  });

  it("aprueba una cuenta", async () => {
    vi.mocked(aprobarSolicitudCuenta).mockResolvedValue({
      ...lucia,
      estado: "APROBADA",
      revisada_por_nombre: "Rosa Recepción",
    });
    render(<SolicitudesCuentaPage />);
    const fila = (await screen.findByText(/Lucía Mendoza/)).closest("li")!;
    await userEvent.click(
      within(fila).getByRole("button", { name: "Aprobar cuenta" }),
    );
    expect(aprobarSolicitudCuenta).toHaveBeenCalledWith(5);
    expect(
      await within(fila).findByText(/Aprobada por Rosa Recepción/),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Tienes 1 cuenta esperando tu aprobación."),
    ).toBeInTheDocument();
  });

  it("rechaza con motivo", async () => {
    vi.mocked(rechazarSolicitudCuenta).mockResolvedValue({
      ...pedro,
      estado: "RECHAZADA",
      motivo: "No es cliente",
    });
    render(<SolicitudesCuentaPage />);
    const fila = (await screen.findByText(/Pedro Ficticio/)).closest("li")!;
    await userEvent.type(
      within(fila).getByLabelText(/Motivo si la rechazas/),
      "No es cliente",
    );
    await userEvent.click(
      within(fila).getByRole("button", { name: "Rechazar" }),
    );
    expect(rechazarSolicitudCuenta).toHaveBeenCalledWith(6, "No es cliente");
    expect(
      await within(fila).findByText(/Motivo: No es cliente/),
    ).toBeInTheDocument();
  });
});
