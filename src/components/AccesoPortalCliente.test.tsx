import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AccesoPortalCliente from "./AccesoPortalCliente";
import {
  darAccesoPortal,
  obtenerAccesoPortal,
  quitarAccesoPortal,
} from "../api/portal";

vi.mock("../api/portal", () => ({
  obtenerAccesoPortal: vi.fn(),
  darAccesoPortal: vi.fn(),
  quitarAccesoPortal: vi.fn(),
}));

const sinAcceso = {
  tiene_acceso: false,
  correo: "ana@correo.test",
  tiene_contrasena: false,
  debe_cambiar_contrasena: false,
};

describe("AccesoPortalCliente", () => {
  beforeEach(() => vi.clearAllMocks());

  it("da acceso sin correo de invitación: el cliente entra con Google", async () => {
    vi.mocked(obtenerAccesoPortal).mockResolvedValue(sinAcceso);
    vi.mocked(darAccesoPortal).mockResolvedValue({
      ...sinAcceso,
      tiene_acceso: true,
    });
    render(<AccesoPortalCliente clienteId={7} />);
    await userEvent.click(
      await screen.findByRole("button", { name: "Dar acceso al portal" }),
    );
    expect(darAccesoPortal).toHaveBeenCalledWith(7);
    expect(await screen.findByRole("status")).toHaveTextContent(/Google/);
    expect(
      screen.getByRole("button", { name: "Restablecer contraseña temporal" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Quitar acceso" }),
    ).toBeInTheDocument();
  });

  it("restablece una contraseña temporal y la oculta después", async () => {
    vi.mocked(obtenerAccesoPortal).mockResolvedValue({
      ...sinAcceso,
      tiene_acceso: true,
    });
    vi.mocked(darAccesoPortal).mockResolvedValue({
      ...sinAcceso,
      tiene_acceso: true,
      tiene_contrasena: true,
      debe_cambiar_contrasena: true,
    });
    render(<AccesoPortalCliente clienteId={7} />);
    await userEvent.click(
      await screen.findByRole("button", {
        name: "Restablecer contraseña temporal",
      }),
    );
    await userEvent.type(
      screen.getByLabelText(/Contraseña temporal/),
      "Hilo-Temporal-2026",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Guardar contraseña temporal" }),
    );
    expect(darAccesoPortal).toHaveBeenCalledWith(7, "Hilo-Temporal-2026");
    expect(
      await screen.findByText(/Debe cambiar su contraseña temporal/),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText(/Contraseña temporal \(/)).toBeNull();
  });

  it("quita el acceso", async () => {
    vi.mocked(obtenerAccesoPortal).mockResolvedValue({
      ...sinAcceso,
      tiene_acceso: true,
    });
    vi.mocked(quitarAccesoPortal).mockResolvedValue(sinAcceso);
    render(<AccesoPortalCliente clienteId={7} />);
    await userEvent.click(
      await screen.findByRole("button", { name: "Quitar acceso" }),
    );
    expect(quitarAccesoPortal).toHaveBeenCalledWith(7);
    expect(
      await screen.findByText("Sin acceso al portal."),
    ).toBeInTheDocument();
  });
});
