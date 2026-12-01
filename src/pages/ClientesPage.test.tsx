import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ClientesPage from "./ClientesPage";
import {
  editarCliente,
  eliminarCliente,
  listarClientes,
  listarMedidasCliente,
} from "../api/clientes";

vi.mock("../api/clientes", () => ({
  crearCliente: vi.fn(),
  editarCliente: vi.fn(),
  eliminarCliente: vi.fn(),
  listarClientes: vi.fn(),
  listarMedidasCliente: vi.fn(),
}));

const clienta = {
  id: 4,
  nombre: "Clienta Ficticia",
  telefono: "0990000001",
  correo: "clienta@ficticia.test",
};

describe("ClientesPage (recepción)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(listarClientes).mockResolvedValue({
      count: 1,
      next: null,
      previous: null,
      results: [clienta],
    });
    vi.mocked(listarMedidasCliente).mockResolvedValue({
      count: 0,
      next: null,
      previous: null,
      results: [],
    });
  });

  async function abrirFicha() {
    render(<ClientesPage />);
    fireEvent.click(await screen.findByRole("button", { name: /Ver ficha/ }));
    await screen.findByText("Datos del cliente");
  }

  it("ya no permite registrar tomas de medidas", async () => {
    await abrirFicha();
    expect(screen.queryByText("Nueva toma de medidas")).toBeNull();
    expect(screen.queryByRole("button", { name: "Guardar toma" })).toBeNull();
    expect(screen.getByText(/Solo la costurera toma medidas/)).toBeTruthy();
  });

  it("edita los datos del cliente", async () => {
    vi.mocked(editarCliente).mockResolvedValue({
      ...clienta,
      nombre: "Clienta Editada",
    });
    await abrirFicha();
    fireEvent.change(screen.getAllByLabelText("Nombre")[1], {
      target: { value: "Clienta Editada" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() =>
      expect(editarCliente).toHaveBeenCalledWith(4, {
        nombre: "Clienta Editada",
        telefono: "0990000001",
        correo: "clienta@ficticia.test",
      }),
    );
    expect(
      await screen.findByText("Datos del cliente actualizados."),
    ).toBeTruthy();
  });

  it("elimina al cliente tras confirmar", async () => {
    vi.mocked(eliminarCliente).mockResolvedValue();
    await abrirFicha();
    fireEvent.click(screen.getByRole("button", { name: "Eliminar cliente" }));
    fireEvent.click(screen.getByRole("button", { name: "Sí, eliminar" }));
    await waitFor(() => expect(eliminarCliente).toHaveBeenCalledWith(4));
    expect(await screen.findByText("Cliente eliminado.")).toBeTruthy();
    expect(screen.queryByText("Datos del cliente")).toBeNull();
  });
});
