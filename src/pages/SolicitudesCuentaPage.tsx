import { useEffect, useState } from "react";
import { extraerMensajeError } from "../api/errores";
import {
  aprobarSolicitudCuenta,
  listarSolicitudesCuenta,
  rechazarSolicitudCuenta,
  type EstadoSolicitudCuenta,
  type SolicitudCuenta,
} from "../api/portal";
import Aviso from "../components/Aviso";
import EncabezadoPagina from "../components/EncabezadoPagina";

/* Cuentas nuevas del portal (pedido de Arelis, 08/12/2026): el cliente crea su
 * cuenta (con correo o con Google) y recepción la aprueba o la rechaza. Al
 * aprobar, la API liga la cuenta a la ficha con ese correo o crea una ficha. */
const FILTROS: { valor: EstadoSolicitudCuenta | ""; texto: string }[] = [
  { valor: "PENDIENTE", texto: "Pendientes" },
  { valor: "APROBADA", texto: "Aprobadas" },
  { valor: "RECHAZADA", texto: "Rechazadas" },
  { valor: "", texto: "Todas" },
];

const TEXTO_ESTADO: Record<EstadoSolicitudCuenta, string> = {
  PENDIENTE: "Pendiente",
  APROBADA: "Aprobada",
  RECHAZADA: "Rechazada",
};

/** Avisa a la barra lateral que cambió el número de pendientes. */
export const EVENTO_CUENTAS_REVISADAS = "fc:cuentas-revisadas";

function FilaSolicitudCuenta({
  solicitud,
  onRevisada,
}: {
  solicitud: SolicitudCuenta;
  onRevisada: (nueva: SolicitudCuenta) => void;
}) {
  const [motivo, setMotivo] = useState("");
  const [trabajando, setTrabajando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function decidir(aprobar: boolean) {
    setTrabajando(true);
    setError(null);
    try {
      onRevisada(
        aprobar
          ? await aprobarSolicitudCuenta(solicitud.id)
          : await rechazarSolicitudCuenta(solicitud.id, motivo),
      );
    } catch (e) {
      setError(extraerMensajeError(e));
    } finally {
      setTrabajando(false);
    }
  }

  const ficha = solicitud.ficha_existente;
  return (
    <li className="fc-card mb-3">
      <div className="d-flex flex-wrap justify-content-between gap-2">
        <strong>
          {solicitud.nombre} · {solicitud.correo}
        </strong>
        <span
          className={`fc-portal__chip fc-portal__chip--${solicitud.estado.toLowerCase()}`}
        >
          {TEXTO_ESTADO[solicitud.estado]}
        </span>
      </div>
      <p className="small mb-2">
        {solicitud.metodo === "GOOGLE"
          ? "Se registró con Google (correo verificado por Google)"
          : "Se registró con correo y contraseña"}{" "}
        · {new Date(solicitud.creada_en).toLocaleString("es-EC")}
      </p>
      <p className="mb-2">
        {ficha
          ? `Ficha del taller con este correo: ${ficha.nombre}${ficha.telefono ? ` (tel. ${ficha.telefono})` : ""}. Al aprobar, verá los pedidos de esa ficha.`
          : "No hay ficha con este correo: al aprobar se crea una ficha nueva."}
      </p>
      {error && (
        <Aviso tono="error" role="alert">
          {error}
        </Aviso>
      )}
      {solicitud.estado === "PENDIENTE" ? (
        <>
          <label
            htmlFor={`motivo-${solicitud.id}`}
            className="form-label small"
          >
            Motivo si la rechazas (opcional)
          </label>
          <input
            id={`motivo-${solicitud.id}`}
            className="form-control mb-2"
            maxLength={300}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
          />
          <div className="fc-form__acciones">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={trabajando}
              onClick={() => void decidir(true)}
            >
              Aprobar cuenta
            </button>
            <button
              type="button"
              className="btn btn-outline-danger btn-sm"
              disabled={trabajando}
              onClick={() => void decidir(false)}
            >
              Rechazar
            </button>
          </div>
        </>
      ) : (
        <p className="small mb-0">
          {TEXTO_ESTADO[solicitud.estado]}
          {solicitud.revisada_por_nombre &&
            ` por ${solicitud.revisada_por_nombre}`}
          {solicitud.motivo && ` · Motivo: ${solicitud.motivo}`}
        </p>
      )}
    </li>
  );
}

export default function SolicitudesCuentaPage() {
  const [estado, setEstado] = useState<EstadoSolicitudCuenta | "">("PENDIENTE");
  const [solicitudes, setSolicitudes] = useState<SolicitudCuenta[] | null>(
    null,
  );
  const [pendientes, setPendientes] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSolicitudes(null);
    setError(null);
    listarSolicitudesCuenta(estado || undefined)
      .then((pagina) => {
        setSolicitudes(pagina.results);
        setPendientes(pagina.pendientes);
      })
      .catch((e) => setError(extraerMensajeError(e)));
  }, [estado]);

  function revisada(nueva: SolicitudCuenta) {
    setSolicitudes((actuales) =>
      (actuales ?? []).map((s) => (s.id === nueva.id ? nueva : s)),
    );
    setPendientes((n) => Math.max(0, n - 1));
    window.dispatchEvent(new Event(EVENTO_CUENTAS_REVISADAS));
  }

  return (
    <section aria-labelledby="titulo-cuentas">
      <EncabezadoPagina
        id="titulo-cuentas"
        etiqueta="RECEPCIÓN"
        titulo="Cuentas nuevas del portal"
        descripcion="Clientes que crearon su cuenta. No pueden entrar al portal hasta que apruebes su cuenta."
      />
      {pendientes > 0 && (
        <Aviso tono="info" role="status">
          {pendientes === 1
            ? "Tienes 1 cuenta esperando tu aprobación."
            : `Tienes ${pendientes} cuentas esperando tu aprobación.`}
        </Aviso>
      )}
      <div
        className="d-flex flex-wrap gap-2 mb-3"
        role="group"
        aria-label="Filtrar"
      >
        {FILTROS.map((filtro) => (
          <button
            key={filtro.texto}
            type="button"
            className={`btn btn-sm ${estado === filtro.valor ? "btn-primary" : "btn-outline-primary"}`}
            aria-pressed={estado === filtro.valor}
            onClick={() => setEstado(filtro.valor)}
          >
            {filtro.texto}
          </button>
        ))}
      </div>
      {error && (
        <Aviso tono="error" role="alert">
          {error}
        </Aviso>
      )}
      {solicitudes === null && !error && <p>Cargando cuentas…</p>}
      {solicitudes?.length === 0 && (
        <p className="text-muted">No hay cuentas en esta lista.</p>
      )}
      {solicitudes && solicitudes.length > 0 && (
        <ul className="list-unstyled">
          {solicitudes.map((solicitud) => (
            <FilaSolicitudCuenta
              key={solicitud.id}
              solicitud={solicitud}
              onRevisada={revisada}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
