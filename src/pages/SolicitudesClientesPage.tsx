import { useEffect, useState } from "react";
import { extraerMensajeError } from "../api/errores";
import {
  listarSolicitudesClientes,
  obtenerFotoSolicitud,
  revisarSolicitud,
  type EstadoSolicitud,
  type SolicitudPersonal,
  type TipoSolicitud,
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

const NOMBRE_TIPO: Record<string, string> = {
  COTIZACION: "Solicitud de cotización",
  CITA: "Cita",
  NUEVO_PEDIDO: "Pedido nuevo",
};

function FilaSolicitud({
  solicitud,
  onRevisada,
}: {
  solicitud: SolicitudPersonal;
  onRevisada: (nueva: SolicitudPersonal) => void;
}) {
  const [respuesta, setRespuesta] = useState("");
  const [monto, setMonto] = useState("");
  const [imagenes, setImagenes] = useState<string[] | null>(null);
  const [trabajando, setTrabajando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function verImagenes() {
    try {
      const datos = await Promise.all(
        solicitud.fotos.map((foto) =>
          obtenerFotoSolicitud(solicitud.id, foto.id),
        ),
      );
      setImagenes(datos.map((d) => d.imagen));
    } catch (e) {
      setError(extraerMensajeError(e));
    }
  }

  async function decidir(decision: "APROBADA" | "RECHAZADA") {
    setTrabajando(true);
    setError(null);
    try {
      onRevisada(
        await revisarSolicitud(
          solicitud.id,
          decision,
          respuesta,
          decision === "APROBADA" && solicitud.tipo === "COTIZACION"
            ? monto
            : undefined,
        ),
      );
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
          {NOMBRE_TIPO[solicitud.tipo] ?? solicitud.tipo} ·{" "}
          {solicitud.cliente_nombre}
          {solicitud.servicio_nombre && ` · ${solicitud.servicio_nombre}`}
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
      {solicitud.fotos.length > 0 &&
        (imagenes ? (
          <div className="fc-portal__vistas mb-2">
            {imagenes.map((src, indice) => (
              <a key={indice} href={src} target="_blank" rel="noreferrer">
                <img
                  src={src}
                  alt={`Imagen ${indice + 1} de ${solicitud.cliente_nombre}`}
                  className="fc-portal__miniatura fc-portal__miniatura--grande"
                />
              </a>
            ))}
          </div>
        ) : (
          <button
            type="button"
            className="btn btn-outline-primary btn-sm mb-2"
            onClick={() => void verImagenes()}
          >
            Ver{" "}
            {solicitud.fotos.length === 1
              ? "imagen"
              : `${solicitud.fotos.length} imágenes`}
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
          {solicitud.tipo === "COTIZACION" && (
            <>
              <label
                htmlFor={`monto-${solicitud.id}`}
                className="form-label small"
              >
                Monto cotizado en USD (se envía al aprobar)
              </label>
              <input
                id={`monto-${solicitud.id}`}
                type="number"
                min="0.01"
                step="0.01"
                inputMode="decimal"
                className="form-control mb-2"
                value={monto}
                onChange={(e) => setMonto(e.target.value)}
              />
            </>
          )}
          <div className="fc-form__acciones">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={trabajando}
              onClick={() => void decidir("APROBADA")}
            >
              {solicitud.tipo === "COTIZACION"
                ? "Enviar cotización"
                : "Aprobar"}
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
        <>
          {solicitud.monto_cotizado && (
            <p className="mb-1">
              <em>Cotizado:</em> ${Number(solicitud.monto_cotizado).toFixed(2)}
            </p>
          )}
          {solicitud.respuesta && (
            <p className="mb-0">
              <em>Respuesta:</em> {solicitud.respuesta}
            </p>
          )}
        </>
      )}
    </li>
  );
}

export default function SolicitudesClientesPage() {
  const [estado, setEstado] = useState<EstadoSolicitud | "">("PENDIENTE");
  const [tipo, setTipo] = useState<TipoSolicitud | "">("");
  const [solicitudes, setSolicitudes] = useState<SolicitudPersonal[] | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSolicitudes(null);
    setError(null);
    listarSolicitudesClientes(estado || undefined, tipo || undefined)
      .then((pagina) => setSolicitudes(pagina.results))
      .catch((e) => setError(extraerMensajeError(e)));
  }, [estado, tipo]);

  return (
    <section aria-labelledby="titulo-solicitudes">
      <EncabezadoPagina
        id="titulo-solicitudes"
        etiqueta="RECEPCIÓN"
        titulo="Solicitudes de clientes"
        descripcion="Diseños para cotizar, citas y pedidos nuevos que envían los clientes desde su portal. Al aprobar un pedido, regístralo en «Nuevo pedido»."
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
      <label htmlFor="filtro-tipo" className="form-label">
        Tipo de solicitud
      </label>
      <select
        id="filtro-tipo"
        className="form-select mb-3"
        style={{ maxWidth: 320 }}
        value={tipo}
        onChange={(e) => setTipo(e.target.value as TipoSolicitud | "")}
      >
        <option value="">Todas</option>
        <option value="COTIZACION">Solicitudes de cotización</option>
        <option value="CITA">Citas</option>
        <option value="NUEVO_PEDIDO">Pedidos nuevos</option>
      </select>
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
