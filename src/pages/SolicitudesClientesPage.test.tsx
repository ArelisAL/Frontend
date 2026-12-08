import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SolicitudesClientesPage from "./SolicitudesClientesPage";
import {
  listarSolicitudesClientes,
  obtenerFotoSolicitud,
  revisarSolicitud,
  type SolicitudPersonal,
} from "../api/portal";

vi.mock("../api/portal", () => ({
  listarSolicitudesClientes: vi.fn(),
  obtenerFotoSolicitud: vi.fn(),
  revisarSolicitud: vi.fn(),
}));

const solicitud: SolicitudPersonal = {
  id: 4,
  tipo: "COTIZACION",
  descripcion: "Vestido como la foto",
  fecha_preferida: null,
  estado: "PENDIENTE",
  respuesta: "",
  revisada_en: null,
  creada_en: "2026-12-08T10:00:00Z",
  tiene_foto: true,
  fotos: [
    { id: 1, creada_en: "2026-12-08T10:00:00Z" },
    { id: 2, creada_en: "2026-12-08T10:00:00Z" },
  ],
  servicio: null,
  servicio_nombre: null,
  monto_cotizado: null,
  cliente_id: 3,
  cliente_nombre: "Ana Prueba",
  cliente_telefono: null,
};

describe("SolicitudesClientesPage", () => {
  beforeEach(() => vi.clearAllMocks());

  it("muestra las imágenes del diseño y envía la cotización con monto", async () => {
    vi.mocked(listarSolicitudesClientes).mockResolvedValue({
      count: 1,
      next: null,
      previous: null,
      results: [solicitud],
    });
    vi.mocked(obtenerFotoSolicitud).mockResolvedValue({
      imagen: "data:image/jpeg;base64,AA==",
      tipo: "image/jpeg",
    });
    vi.mocked(revisarSolicitud).mockResolvedValueOnce({
      ...solicitud,
      estado: "APROBADA",
      monto_cotizado: "85.50",
    });
    render(<SolicitudesClientesPage />);
    await userEvent.click(
      await screen.findByRole("button", { name: "Ver 2 imágenes" }),
    );
    expect(await screen.findAllByRole("img")).toHaveLength(2);
    expect(obtenerFotoSolicitud).toHaveBeenCalledWith(4, 2);
    await userEvent.type(screen.getByLabelText(/Monto cotizado/), "85.50");
    await userEvent.click(
      screen.getByRole("button", { name: "Enviar cotización" }),
    );
    expect(revisarSolicitud).toHaveBeenCalledWith(4, "APROBADA", "", "85.50");
    expect(await screen.findByText(/85.50/)).toBeInTheDocument();
  });
});
