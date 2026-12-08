import { useEffect, useMemo, useState } from "react";
import { extraerMensajeError } from "../../api/errores";
import {
  listarServiciosReferenciales,
  type ServicioReferencial,
} from "../../api/portal";
import Aviso from "../../components/Aviso";
import EncabezadoPagina from "../../components/EncabezadoPagina";
import { dinero } from "./formato";

export default function PortalServiciosPage() {
  const [servicios, setServicios] = useState<ServicioReferencial[] | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState("");

  useEffect(() => {
    listarServiciosReferenciales()
      .then(setServicios)
      .catch((e) => setError(extraerMensajeError(e)));
  }, []);

  const grupos = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();
    const mapa = new Map<string, ServicioReferencial[]>();
    for (const servicio of servicios ?? []) {
      if (termino && !servicio.nombre.toLowerCase().includes(termino)) continue;
      mapa.set(servicio.categoria, [
        ...(mapa.get(servicio.categoria) ?? []),
        servicio,
      ]);
    }
    return [...mapa.entries()];
  }, [servicios, busqueda]);

  return (
    <section aria-labelledby="portal-servicios">
      <EncabezadoPagina
        id="portal-servicios"
        etiqueta="MI PORTAL"
        titulo="Servicios y precios referenciales"
        descripcion="Precios de referencia del taller. El valor final se confirma en tu cotización."
      />
      {error && (
        <Aviso tono="error" role="alert">
          {error}
        </Aviso>
      )}
      <label htmlFor="buscar-servicio" className="form-label">
        Buscar servicio
      </label>
      <input
        id="buscar-servicio"
        type="search"
        className="form-control mb-3"
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
        placeholder="Ej.: basta, vestido…"
      />
      {servicios === null && !error && <p aria-live="polite">Cargando…</p>}
      {grupos.map(([categoria, lista]) => (
        <section key={categoria} className="fc-card mb-3">
          <h2 className="h6 fc-portal__titulo-seccion">{categoria}</h2>
          <ul className="list-unstyled fc-portal__lineas mb-0">
            {lista.map((servicio) => (
              <li key={servicio.id}>
                <span>
                  {servicio.nombre}
                  {servicio.descripcion && (
                    <small className="d-block">{servicio.descripcion}</small>
                  )}
                </span>
                <strong>
                  {servicio.requiere_valoracion
                    ? servicio.tarifa_base
                      ? `Desde ${dinero(servicio.tarifa_base)}`
                      : "Según valoración"
                    : dinero(servicio.tarifa_base)}
                </strong>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </section>
  );
}
