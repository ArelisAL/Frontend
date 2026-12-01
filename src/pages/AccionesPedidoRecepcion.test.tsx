import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AccionesPedidoRecepcion from "./AccionesPedidoRecepcion";
import {
  asignarCosturera,
  editarPedido,
  eliminarPedido,
  listarCosturerasDisponibles,
  listarPrendasPedidos,
  type Pedido,
} from "../api/pedidos";
import { listarClientes } from "../api/clientes";

vi.mock("../api/pedidos", () => ({
  asignarCosturera: vi.fn(),
  editarPedido: vi.fn(),
  eliminarPedido: vi.fn(),
  listarCosturerasDisponibles: vi.fn(),
  listarPrendasPedidos: vi.fn(),
}));

vi.mock("../api/clientes", () => ({
  listarClientes: vi.fn(),
}));

const base: Pedido = {
  id: 1,
  codigo: "FC-0101",
  cliente: 3,
  cliente_nombre: "Clienta Ficticia",
  prenda: 2,
  prenda_nombre: "Falda",
  categoria_codigo: "MUJER",
  descripcion: "Con forro",
  fecha_entrega: "2099-12-02",
  estado: "PENDIENTE",
  costurera: null,
  costurera_nombre: null,
  nota_interna: "",
  total: "0.00",
  total_cerrado_en: null,
  creado_en: "2026-11-20T10:00:00Z",
  entregado_en: null,
  medidas_ultima_toma: null,
};

describe("AccionesPedidoRecepcion", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(listarCosturerasDisponibles).mockResolvedValue([
      { id: 9, nombre: "Costurera Ficticia" },
    ]);
    vi.mocked(listarPrendasPedidos).mockResolvedValue({
      count: 2,
      next: null,
      previous: null,
      results: [
        { id: 2, codigo: "faldas", nombre: "Falda", categoria: "MUJER" },
        { id: 5, codigo: "camisas", nombre: "Camisa", categoria: "HOMBRE" },
      ],
    });
    vi.mocked(listarClientes).mockResolvedValue({
      count: 2,
      next: null,
      previous: null,
      results: [
        {
          id: 3,
          nombre: "Clienta Ficticia",
          telefono: "0990000001",
          correo: "",
        },
        {
          id: 4,
          nombre: "Otra Clienta Ficticia",
          telefono: "0990000002",
          correo: "",
        },
      ],
    });
  });

  it("edita la fecha y la descripción", async () => {
    vi.mocked(editarPedido).mockResolvedValue(base);
    const onActualizado = vi.fn();
    render(
      <AccionesPedidoRecepcion
        pedido={base}
        onActualizado={onActualizado}
        onEliminado={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText("Descripción"), {
      target: { value: "Sin forro" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() =>
      expect(editarPedido).toHaveBeenCalledWith("FC-0101", {
        fecha_entrega: "2099-12-02",
        descripcion: "Sin forro",
      }),
    );
    expect(onActualizado).toHaveBeenCalledWith("Pedido actualizado.");
  });

  it("en «Pendiente» cambia clienta, prenda y costurera", async () => {
    vi.mocked(editarPedido).mockResolvedValue(base);
    render(
      <AccionesPedidoRecepcion
        pedido={base}
        onActualizado={vi.fn()}
        onEliminado={vi.fn()}
      />,
    );
    await screen.findByRole("option", { name: "Camisa" });
    await screen.findByRole("option", { name: "Otra Clienta Ficticia" });
    await screen.findByRole("option", { name: "Costurera Ficticia" });
    fireEvent.change(screen.getByLabelText("Prenda"), {
      target: { value: "5" },
    });
    fireEvent.change(screen.getByLabelText("Clienta"), {
      target: { value: "4" },
    });
    fireEvent.change(screen.getByLabelText("Costurera"), {
      target: { value: "9" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() =>
      expect(editarPedido).toHaveBeenCalledWith("FC-0101", {
        fecha_entrega: "2099-12-02",
        descripcion: "Con forro",
        prenda: 5,
        cliente: 4,
        costurera: 9,
      }),
    );
  });

  it("después de «Pendiente» solo corrige fecha y descripción", () => {
    render(
      <AccionesPedidoRecepcion
        pedido={{
          ...base,
          estado: "EN_PROCESO",
          costurera: 9,
          costurera_nombre: "Costurera Ficticia",
        }}
        onActualizado={vi.fn()}
        onEliminado={vi.fn()}
      />,
    );
    expect(screen.queryByLabelText("Prenda")).toBeNull();
    expect(screen.queryByLabelText("Clienta")).toBeNull();
    expect(screen.getByLabelText("Fecha de entrega")).toBeTruthy();
  });

  it("asigna una costurera a un pedido avanzado que no tiene", async () => {
    vi.mocked(asignarCosturera).mockResolvedValue();
    const onActualizado = vi.fn();
    render(
      <AccionesPedidoRecepcion
        pedido={{ ...base, estado: "EN_PROCESO" }}
        onActualizado={onActualizado}
        onEliminado={vi.fn()}
      />,
    );
    await screen.findByRole("option", { name: "Costurera Ficticia" });
    fireEvent.change(screen.getByLabelText("Asignar costurera"), {
      target: { value: "9" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Asignar" }));
    await waitFor(() =>
      expect(asignarCosturera).toHaveBeenCalledWith("FC-0101", 9),
    );
    expect(onActualizado).toHaveBeenCalledWith("Costurera asignada.");
  });

  it("pide confirmación antes de eliminar y muestra el error de la API", async () => {
    vi.mocked(eliminarPedido).mockRejectedValue({
      isAxiosError: true,
      response: {
        data: {
          error: "pedido_no_eliminable",
          detalle: "No se puede eliminar: el pedido tiene abonos registrados.",
        },
      },
    });
    const onEliminado = vi.fn();
    render(
      <AccionesPedidoRecepcion
        pedido={base}
        onActualizado={vi.fn()}
        onEliminado={onEliminado}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Eliminar pedido" }));
    expect(eliminarPedido).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Sí, eliminar" }));
    await waitFor(() => expect(eliminarPedido).toHaveBeenCalledWith("FC-0101"));
    expect(onEliminado).not.toHaveBeenCalled();
  });

  it("no ofrece editar, asignar ni eliminar un pedido entregado", () => {
    render(
      <AccionesPedidoRecepcion
        pedido={{
          ...base,
          estado: "ENTREGADO",
          costurera: 9,
          costurera_nombre: "Costurera Ficticia",
        }}
        onActualizado={vi.fn()}
        onEliminado={vi.fn()}
      />,
    );
    expect(
      screen.getByText("Un pedido entregado ya no se modifica."),
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Eliminar pedido" }),
    ).toBeNull();
    expect(screen.queryByLabelText("Asignar costurera")).toBeNull();
  });
});
