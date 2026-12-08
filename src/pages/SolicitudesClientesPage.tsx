import { useEffect, useState } from "react";
import { extraerMensajeError } from "../api/errores";
import {
  listarSolicitudesClientes,
  obtenerFotoSolicitud,
  revisarSolicitud,
  type EstadoSolicitud,
  type SolicitudPersonal,
} from "../api/portal";
import Aviso from "../components/Aviso";
import EncabezadoPagina from "../components/EncabezadoPagina";

/* Recepción y administradora revisan las citas y pedidos que piden los
 * clientes desde su portal. Aprobar no crea el pedido: se registra como
 * siempre en «Nuevo pedido». */
const FILTROS: { valor: EstadoSolicitud | ""; texto: string }[] = [
  { valor: "PENDIENTE", texto: "Pendientes" },
  { valor: "APROBADA", texto: "Aprobadas" },
  { valor: "RECHAZADA", texto: "Rechazadas" },
  { valor: "", texto: "Todas" },
];

function FilaSolicitud({
  solicitud,
  onRevisada,
}: {
  solicitud: SolicitudPersonal;
  onRevisada: (nueva: SolicitudPersonal) => void;
}) {
  const [respuesta, setRespuesta] = useState("");
  const [foto, setFoto] = useState<string | null>(null);
  const [trabajando, setTrabajando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function verFoto() {
    try {
      setFoto((await obtenerFotoSolicitud(solicitud.id)).imagen);
    } catch (e) {
      setError(extraerMensajeError(e));
    }
  }

  async function decidir(decision: "APROBADA" | "RECHAZADA") {
    setTrabajando(true);
    setError(null);
    try {
      onRevisada(await revisarSolicitud(solicitud.id, decision, respuesta));
    } catch (e) {
      setError(extraerMensajeError(e));
    } finally {
      setTrabajando(false);
    }
  }

  return (
    <li className="fc-card mb-3">
      <div className="d-flex flex-wrap justify-content-between gap-2">
        <strong>
          {solicitud.tipo === "CITA" ? "Cita" : "Pedido nuevo"} ·{" "}
          {solicitud.cliente_nombre}
        </strong>
        <span
          className={`fc-portal__chip fc-portal__chip--${solicitud.estado.toLowerCase()}`}
        >
          {solicitud.estado.charAt(0) + solicitud.estado.slice(1).toLowerCase()}
        </span>
      </div>
      <p className="mb-1">{solicitud.descripcion}</p>
      <p className="small mb-2">
        {solicitud.cliente_telefono && `Tel. ${solicitud.cliente_telefono} · `}
        Enviada {new Date(solicitud.creada_en).toLocaleString("es-EC")}
        {solicitud.fecha_preferida &&
          ` · fecha preferida ${solicitud.fecha_preferida}`}
      </p>
      {solicitud.tiene_foto &&
        (foto ? (
          <img
            src={foto}
            alt={`Foto de referencia de ${solicitud.cliente_nombre}`}
            className="fc-portal__foto mb-2"
          />
        ) : (
          <button
            type="button"
            className="btn btn-outline-primary btn-sm mb-2"
            onClick={() => void verFoto()}
          >
            Ver foto de referencia
          </button>
        ))}
      {error && (
        <Aviso tono="error" role="alert">
          {error}
        </Aviso>
      )}
      {solicitud.estado === "PENDIENTE" ? (
        <>
          <label
            htmlFor={`respuesta-${solicitud.id}`}
            className="form-label small"
          >
            Respuesta para el cliente (opcional)
          </label>
          <textarea
            id={`respuesta-${solicitud.id}`}
            className="form-control mb-2"
            rows={2}
            maxLength={500}
            value={respuesta}
            onChange={(e) => setRespuesta(e.target.value)}
          />
          <div className="fc-form__acciones">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={trabajando}
              onClick={() => void decidir("APROBADA")}
            >
              Aprobar
            </button>
            <button
              type="button"
              className="btn btn-outline-danger btn-sm"
              disabled={trabajando}
              onClick={() => void decidir("RECHAZADA")}
            >
              Rechazar
            </button>
          </div>
        </>
      ) : (
        solicitud.respuesta && (
          <p className="mb-0">
            <em>Respuesta:</em> {solicitud.respuesta}
          </p>
        )
      )}
    </li>
  );
}

export default function SolicitudesClientesPage() {
  const [estado, setEstado] = useState<EstadoSolicitud | "">("PENDIENTE");
  const [solicitudes, setSolicitudes] = useState<SolicitudPersonal[] | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSolicitudes(null);
    setError(null);
    listarSolicitudesClientes(estado || undefined)
      .then((pagina) => setSolicitudes(pagina.results))
      .catch((e) => setError(extraerMensajeError(e)));
  }, [estado]);

  return (
    <section aria-labelledby="titulo-solicitudes">
      <EncabezadoPagina
        id="titulo-solicitudes"
        etiqueta="RECEPCIÓN"
        titulo="Solicitudes de clientes"
        descripcion="Citas y pedidos nuevos que piden los clientes desde su portal. Al aprobar un pedido, regístralo en «Nuevo pedido»."
      />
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
      {solicitudes === null && !error && <p aria-live="polite">Cargando…</p>}
      {solicitudes?.length === 0 && (
        <Aviso tono="neutro">No hay solicitudes en esta lista.</Aviso>
      )}
      <ul className="list-unstyled">
        {solicitudes?.map((solicitud) => (
          <FilaSolicitud
            key={solicitud.id}
            solicitud={solicitud}
            onRevisada={(nueva) =>
              setSolicitudes((actuales) =>
                (actuales ?? []).map((s) => (s.id === nueva.id ? nueva : s)),
              )
            }
          />
        ))}
      </ul>
    </section>
  );
}
