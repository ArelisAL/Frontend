import { NavLink, Link, Navigate, Route, Routes } from "react-router-dom";
import type { Usuario } from "../../api/auth";
import logo from "../../assets/logo-fran-costuras.png";
import PortalPedidosPage from "./PortalPedidosPage";
import PortalPedidoPage from "./PortalPedidoPage";
import PortalComprobantePage from "./PortalComprobantePage";
import PortalMedidasPage from "./PortalMedidasPage";
import PortalServiciosPage from "./PortalServiciosPage";
import PortalSolicitudesPage from "./PortalSolicitudesPage";

/* Portal del cliente (07/12/2026): barra superior propia y rutas /portal/*.
 * La seguridad real está en la API: cada endpoint del portal solo devuelve
 * datos del cliente dueño de la cuenta. */
const ENLACES = [
  { destino: "/portal", texto: "Mis pedidos", fin: true },
  { destino: "/portal/medidas", texto: "Mis medidas", fin: false },
  { destino: "/portal/servicios", texto: "Servicios", fin: false },
  {
    destino: "/portal/solicitudes",
    texto: "Citas y pedidos nuevos",
    fin: false,
  },
];

export default function PortalCliente({
  usuario,
  onCerrarSesion,
}: {
  usuario: Usuario;
  onCerrarSesion: () => void;
}) {
  return (
    <div className="fc-portal">
      <header className="fc-portal__barra">
        <Link to="/portal" className="fc-portal__marca">
          <img src={logo} alt="Fran-Costuras — Diseña, Cose, Crea" />
        </Link>
        <nav aria-label="Portal del cliente" className="fc-portal__nav">
          {ENLACES.map((enlace) => (
            <NavLink
              key={enlace.destino}
              to={enlace.destino}
              end={enlace.fin}
              className={({ isActive }) =>
                `fc-portal__enlace${isActive ? " fc-portal__enlace--activo" : ""}`
              }
            >
              {enlace.texto}
            </NavLink>
          ))}
        </nav>
        <div className="fc-portal__usuario">
          <span>{usuario.nombre}</span>
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={onCerrarSesion}
          >
            Salir
          </button>
        </div>
      </header>
      <main className="fc-portal__contenido">
        <Routes>
          <Route path="/portal" element={<PortalPedidosPage />} />
          <Route
            path="/portal/pedidos/:codigo"
            element={<PortalPedidoPage />}
          />
          <Route
            path="/portal/pedidos/:codigo/comprobante/:pagoId"
            element={<PortalComprobantePage />}
          />
          <Route path="/portal/medidas" element={<PortalMedidasPage />} />
          <Route path="/portal/servicios" element={<PortalServiciosPage />} />
          <Route
            path="/portal/solicitudes"
            element={<PortalSolicitudesPage />}
          />
          <Route path="*" element={<Navigate to="/portal" replace />} />
        </Routes>
      </main>
    </div>
  );
}
