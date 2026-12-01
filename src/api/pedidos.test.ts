import { describe, expect, it, vi } from "vitest";

vi.mock("./http", () => ({ api: { get: vi.fn() } }));

import { api } from "./http";
import { listarServiciosCotizables } from "./pedidos";

const servicio = (id: number) => ({
  id,
  codigo: `MUJ-${id}`,
  nombre: `Servicio ${id}`,
  categoria: "Confección mujer",
  unidad: "prenda",
  tarifa_base: "18.00",
});

describe("listarServiciosCotizables", () => {
  it("junta todas las páginas del catálogo", async () => {
    vi.mocked(api.get)
      .mockResolvedValueOnce({
        data: {
          count: 3,
          next: "p2",
          previous: null,
          results: [servicio(1), servicio(2)],
        },
      })
      .mockResolvedValueOnce({
        data: { count: 3, next: null, previous: "p1", results: [servicio(3)] },
      });
    const datos = await listarServiciosCotizables();
    expect(datos.results.map((item) => item.id)).toEqual([1, 2, 3]);
    expect(api.get).toHaveBeenNthCalledWith(2, "/servicios/cotizables/", {
      params: { page: 2 },
    });
  });
});
