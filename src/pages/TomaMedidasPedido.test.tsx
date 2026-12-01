import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import TomaMedidasPedido from "./TomaMedidasPedido";
import {
  listarCategorias,
  listarMedidasCliente,
  listarMedidasPrenda,
  listarPrendas,
  registrarMedida,
} from "../api/clientes";
import type { Pedido } from "../api/pedidos";

vi.mock("../api/clientes", () => ({
  listarCategorias: vi.fn(),
  listarMedidasCliente: vi.fn(),
  listarMedidasPrenda: vi.fn(),
  listarPrendas: vi.fn(),
  registrarMedida: vi.fn(),
}));

const pagina = <T,>(results: T[]) => ({
  count: results.length,
  next: null,
  previous: null,
  results,
});

const pedido = {
  id: 1,
  codigo: "FC-0001",
  cliente: 4,
  cliente_nombre: "Cliente Ficticio",
  prenda: 10,
  prenda_nombre: "Blusa",
  categoria_codigo: "MUJER",
  categoria_nombre: "Mujer",
  descripcion: "",
  fecha_entrega: "2026-12-20",
  estado: "PENDIENTE",
  costurera: 3,
  costurera_nombre: "Costurera Ficticia",
  nota_interna: "",
  total: "0.00",
  creado_en: "2026-12-01T10:00:00Z",
  entregado_en: null,
  medidas_ultima_toma: null,
} as Pedido;

describe("TomaMedidasPedido (costurera)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(listarCategorias).mockResolvedValue(
      pagina([
        { id: 1, codigo: "MUJER", nombre: "Mujer", tipos_medida: [] },
        { id: 2, codigo: "HOMBRE", nombre: "Hombre", tipos_medida: [] },
      ]),
    );
    vi.mocked(listarMedidasCliente).mockResolvedValue(pagina([]));
    vi.mocked(listarPrendas).mockImplementation(async (categoria) =>
      categoria === "HOMBRE"
        ? pagina([
            {
              id: 20,
              codigo: "camisas",
              nombre: "Camisa",
              categoria: "HOMBRE",
            },
          ])
        : pagina([
            { id: 10, codigo: "blusas", nombre: "Blusa", categoria: "MUJER" },
          ]),
    );
    vi.mocked(listarMedidasPrenda).mockImplementation(async (id) =>
      id === 20
        ? pagina([
            {
              codigo: "contorno_pecho",
              nombre: "Contorno de pecho",
              como_se_toma: "Alrededor del pecho.",
              opcional: false,
            },
          ])
        : pagina([
            {
              codigo: "contorno_busto",
              nombre: "Contorno de busto",
              como_se_toma: "Alrededor del busto.",
              opcional: false,
            },
          ]),
    );
    vi.mocked(registrarMedida).mockResolvedValue({
      id: 1,
      cliente: 4,
      categoria: "HOMBRE",
      prenda: "camisas",
      valores_cm: { contorno_pecho: 98.5 },
      fecha: "2026-12-01T10:00:00Z",
      tomada_por: "Costurera Ficticia",
    });
  });

  it("parte de la categoría y la prenda del pedido", async () => {
    render(<TomaMedidasPedido pedido={pedido} />);
    expect(await screen.findByLabelText(/Contorno de busto/)).toBeTruthy();
    expect(
      (screen.getByLabelText("Categoría") as HTMLSelectElement).value,
    ).toBe("MUJER");
  });

  it("permite cambiar a Hombre y guarda con esa categoría y prenda", async () => {
    render(<TomaMedidasPedido pedido={pedido} />);
    await screen.findByLabelText(/Contorno de busto/);
    await screen.findByRole("option", { name: "Hombre" });

    fireEvent.change(screen.getByLabelText("Categoría"), {
      target: { value: "HOMBRE" },
    });
    await screen.findByRole("option", { name: "Camisa" });
    fireEvent.change(screen.getByLabelText("Prenda"), {
      target: { value: "20" },
    });
    fireEvent.change(await screen.findByLabelText(/Contorno de pecho/), {
      target: { value: "98.5" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Guardar nueva toma" }));

    await waitFor(() =>
      expect(registrarMedida).toHaveBeenCalledWith(4, {
        categoria: "HOMBRE",
        prenda: 20,
        valores_cm: { contorno_pecho: 98.5 },
      }),
    );
    expect(await screen.findByText(/Toma de medidas guardada/)).toBeTruthy();
  });
});
