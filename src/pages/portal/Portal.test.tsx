import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import PortalPedidosPage from "./PortalPedidosPage";
import PortalPedidoPage from "./PortalPedidoPage";
import PortalSolicitudesPage from "./PortalSolicitudesPage";
import { PortalRestablecerPage } from "./PortalAccesoPages";
import {
  crearSolicitud,
  listarMisPedidos,
  listarMisSolicitudes,
  obtenerCotizacion,
  obtenerEstadoCuenta,
  obtenerMiPedido,
  responderCotizacion,
  restablecerContrasena,
  type Cotizacion,
} from "../../api/portal";

vi.mock("../../api/portal", () => ({
  listarMisPedidos: vi.fn(),
  obtenerMiPedido: vi.fn(),
  obtenerCotizacion: vi.fn(),
  obtenerEstadoCuenta: vi.fn(),
  obtenerFotoMiPedido: vi.fn(),
  responderCotizacion: vi.fn(),
  listarMisSolicitudes: vi.fn(),
  listarServiciosReferenciales: vi.fn(() => Promise.resolve([])),
  obtenerFotoMiSolicitud: vi.fn(),
  crearSolicitud: vi.fn(),
  restablecerContrasena: vi.fn(),
  recuperarConGoogle: vi.fn(),
  solicitarRecuperacion: vi.fn(),
}));

const pedido = {
  codigo: "FC-0001",
  prenda: "Vestido",
  descripcion: "Vestido de fiesta",
  estado: "TERMINADO",
  estado_display: "Terminado",
  fecha_entrega: "2026-12-20",
  creado_en: "2026-12-01T10:00:00Z",
  entregado_en: null,
};

const cotizacion: Cotizacion = {
  codigo: "FC-0001",
  lineas: [
    {
      servicio: "Vestido de fiesta",
      detalle: "",
      cantidad: 1,
      precio_unitario: "60.00",
      subtotal: "60.00",
    },
  ],
  total: "60.00",
  cerrada: true,
  puede_responder: true,
  respuesta: null,
  nota: "Valores referenciales.",
};

function enRuta(elemento: React.ReactElement, ruta: string, patron: string) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path={patron} element={elemento} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("Portal del cliente", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  it("lista los pedidos del cliente con estado y fecha prometida", async () => {
    vi.mocked(listarMisPedidos).mockResolvedValueOnce({
      count: 1,
      next: null,
      previous: null,
      results: [pedido],
    });
    enRuta(<PortalPedidosPage />, "/portal", "/portal");
    expect(await screen.findByText("Vestido")).toBeInTheDocument();
    expect(screen.getByText("Listo para retirar")).toBeInTheDocument();
    expect(screen.getByText(/Fecha prometida/)).toBeInTheDocument();
  });

  it("muestra el error de la API cuando el pedido no es del cliente", async () => {
    vi.mocked(obtenerMiPedido).mockRejectedValueOnce({
      response: { status: 404, data: { detalle: "El pedido no existe." } },
    });
    vi.mocked(obtenerCotizacion).mockResolvedValueOnce(cotizacion);
    vi.mocked(obtenerEstadoCuenta).mockResolvedValueOnce({
      codigo: "FC-0002",
      total_cerrado: true,
      total: "1.00",
      pagado: "0.00",
      saldo: "1.00",
      anticipo_definido: false,
      abonos: [],
    });
    enRuta(
      <PortalPedidoPage />,
      "/portal/pedidos/FC-0002",
      "/portal/pedidos/:codigo",
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "El pedido no existe.",
    );
  });

  it("muestra saldo y permite aceptar la cotización", async () => {
    vi.mocked(obtenerMiPedido).mockResolvedValueOnce({
      ...pedido,
      historial: [],
      fotos: [],
    });
    vi.mocked(obtenerCotizacion).mockResolvedValueOnce(cotizacion);
    vi.mocked(obtenerEstadoCuenta).mockResolvedValueOnce({
      codigo: "FC-0001",
      total_cerrado: true,
      total: "60.00",
      pagado: "20.00",
      saldo: "40.00",
      anticipo_definido: false,
      abonos: [{ id: 7, monto: "20.00", fecha: "2026-12-02T10:00:00Z" }],
    });
    vi.mocked(responderCotizacion).mockResolvedValueOnce({
      ...cotizacion,
      puede_responder: false,
      respuesta: {
        decision: "ACEPTADA",
        comentario: "",
        total_respondido: "60.00",
        respondida_en: "2026-12-03T10:00:00Z",
      },
    });
    enRuta(
      <PortalPedidoPage />,
      "/portal/pedidos/FC-0001",
      "/portal/pedidos/:codigo",
    );
    expect(await screen.findByText("$40.00")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Comprobante" })).toHaveAttribute(
      "href",
      "/portal/pedidos/FC-0001/comprobante/7",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Aceptar cotización" }),
    );
    expect(responderCotizacion).toHaveBeenCalledWith("FC-0001", "ACEPTADA", "");
    expect(await screen.findByText(/Aceptaste/)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Aceptar cotización" }),
    ).not.toBeInTheDocument();
  });

  it("envía una solicitud de cita", async () => {
    vi.mocked(listarMisSolicitudes).mockResolvedValue({
      count: 0,
      next: null,
      previous: null,
      results: [],
    });
    vi.mocked(crearSolicitud).mockResolvedValueOnce({
      id: 1,
      tipo: "CITA",
      descripcion: "Tomar medidas",
      fecha_preferida: null,
      estado: "PENDIENTE",
      respuesta: "",
      revisada_en: null,
      creada_en: "2026-12-07T10:00:00Z",
      tiene_foto: false,
      fotos: [],
      servicio: null,
      servicio_nombre: null,
      monto_cotizado: null,
    });
    enRuta(
      <PortalSolicitudesPage />,
      "/portal/solicitudes",
      "/portal/solicitudes",
    );
    await userEvent.click(screen.getByLabelText(/Una cita/));
    await userEvent.type(
      screen.getByLabelText("Cuéntanos qué necesitas"),
      "Tomar medidas",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Enviar solicitud" }),
    );
    expect(crearSolicitud).toHaveBeenCalledWith(
      expect.objectContaining({ tipo: "CITA", descripcion: "Tomar medidas" }),
    );
    expect(
      await screen.findByText(/Recibimos tu solicitud/),
    ).toBeInTheDocument();
  });

  it("pide cotización: exige imagen y envía las imágenes del diseño", async () => {
    vi.mocked(listarMisSolicitudes).mockResolvedValue({
      count: 0,
      next: null,
      previous: null,
      results: [],
    });
    vi.mocked(crearSolicitud).mockResolvedValueOnce({
      id: 2,
      tipo: "COTIZACION",
      descripcion: "Vestido lila",
      fecha_preferida: null,
      estado: "PENDIENTE",
      respuesta: "",
      revisada_en: null,
      creada_en: "2026-12-08T10:00:00Z",
      tiene_foto: true,
      fotos: [{ id: 1, creada_en: "2026-12-08T10:00:00Z" }],
      servicio: null,
      servicio_nombre: null,
      monto_cotizado: null,
    });
    enRuta(
      <PortalSolicitudesPage />,
      "/portal/solicitudes",
      "/portal/solicitudes",
    );
    await userEvent.type(
      screen.getByLabelText(/Describe el diseño/),
      "Vestido lila",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Enviar para cotizar" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Adjunta al menos una imagen",
    );
    expect(crearSolicitud).not.toHaveBeenCalled();

    const imagen = new File(["x"], "diseno.jpg", { type: "image/jpeg" });
    await userEvent.upload(
      screen.getByLabelText(/Imágenes del diseño/),
      imagen,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Enviar para cotizar" }),
    );
    expect(crearSolicitud).toHaveBeenCalledWith(
      expect.objectContaining({ tipo: "COTIZACION", fotos: [imagen] }),
    );
    expect(await screen.findByText(/Enviamos tu diseño/)).toBeInTheDocument();
  });

  it("crea la contraseña con el enlace del correo", async () => {
    vi.mocked(restablecerContrasena).mockResolvedValueOnce();
    enRuta(
      <PortalRestablecerPage />,
      "/portal/restablecer-contrasena?uid=MQ&token=abc",
      "/portal/restablecer-contrasena",
    );
    await userEvent.type(
      screen.getByLabelText(/Contraseña nueva/),
      "Aguja-Rosa-2026",
    );
    await userEvent.type(
      screen.getByLabelText("Repite la contraseña"),
      "Aguja-Rosa-2026",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Guardar contraseña" }),
    );
    expect(restablecerContrasena).toHaveBeenCalledWith(
      "MQ",
      "abc",
      "Aguja-Rosa-2026",
    );
    expect(
      await screen.findByText(/Ya puedes iniciar sesión/),
    ).toBeInTheDocument();
  });
});
