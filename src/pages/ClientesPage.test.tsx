import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ClientesPage from "./ClientesPage";
import {
  crearCliente,
  editarCliente,
  eliminarCliente,
  listarClientes,
  listarMedidasCliente,
} from "../api/clientes";

vi.mock("../api/portal", () => ({
  obtenerAccesoPortal: vi.fn(() =>
    Promise.resolve({
      tiene_acceso: false,
      correo: null,
      tiene_contrasena: false,
      debe_cambiar_contrasena: false,
    }),
  ),
  darAccesoPortal: vi.fn(),
  quitarAccesoPortal: vi.fn(),
}));
vi.mock("../api/clientes", () => ({
  GENEROS_CLIENTE: [
    { valor: "FEMENINO", nombre: "Femenino" },
    { valor: "MASCULINO", nombre: "Masculino" },
  ],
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
    fireEvent.change(screen.getAllByLabelText("Género")[1], {
      target: { value: "FEMENINO" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() =>
      expect(editarCliente).toHaveBeenCalledWith(4, {
        nombre: "Clienta Editada",
        telefono: "0990000001",
        correo: "clienta@ficticia.test",
        genero: "FEMENINO",
      }),
    );
    expect(
      await screen.findByText("Datos del cliente actualizados."),
    ).toBeTruthy();
  });

  it("registra un cliente con género", async () => {
    vi.mocked(crearCliente).mockResolvedValue({
      id: 9,
      nombre: "Cliente Nuevo",
      telefono: "0990000009",
      correo: "",
      genero: "MASCULINO",
      genero_nombre: "Masculino",
    });
    render(<ClientesPage />);
    await screen.findByText("Clienta Ficticia");
    fireEvent.change(screen.getByLabelText("Nombre"), {
      target: { value: "Cliente Nuevo" },
    });
    fireEvent.change(screen.getByLabelText("Teléfono"), {
      target: { value: "0990000009" },
    });
    fireEvent.change(screen.getByLabelText("Género"), {
      target: { value: "MASCULINO" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Guardar cliente" }));
    await waitFor(() =>
      expect(crearCliente).toHaveBeenCalledWith({
        nombre: "Cliente Nuevo",
        telefono: "0990000009",
        correo: "",
        genero: "MASCULINO",
      }),
    );
    expect(
      await screen.findByText("Masculino", { selector: "small" }),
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
