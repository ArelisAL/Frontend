import { useEffect, useState, type FormEvent } from "react";
import { extraerMensajeError } from "../../api/errores";
import {
  crearSolicitud,
  listarMisSolicitudes,
  type Solicitud,
  type TipoSolicitud,
} from "../../api/portal";
import Aviso from "../../components/Aviso";
import EncabezadoPagina from "../../components/EncabezadoPagina";
import { fecha } from "./formato";

const ESTADO: Record<string, string> = {
  PENDIENTE: "En revisión",
  APROBADA: "Aprobada",
  RECHAZADA: "No aprobada",
};

export default function PortalSolicitudesPage() {
  const [solicitudes, setSolicitudes] = useState<Solicitud[] | null>(null);
  const [tipo, setTipo] = useState<TipoSolicitud>("CITA");
  const [descripcion, setDescripcion] = useState("");
  const [fechaPreferida, setFechaPreferida] = useState("");
  const [foto, setFoto] = useState<File | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exito, setExito] = useState<string | null>(null);

  function cargar() {
    listarMisSolicitudes()
      .then((pagina) => setSolicitudes(pagina.results))
      .catch((e) => setError(extraerMensajeError(e)));
  }

  useEffect(cargar, []);

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setEnviando(true);
    setError(null);
    setExito(null);
    try {
      await crearSolicitud({
        tipo,
        descripcion,
        fecha_preferida: fechaPreferida || undefined,
        foto,
      });
      setDescripcion("");
      setFechaPreferida("");
      setFoto(null);
      (evento.target as HTMLFormElement).reset();
      setExito("Recibimos tu solicitud. Recepción te responderá pronto.");
      cargar();
    } catch (e) {
      setError(extraerMensajeError(e));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section aria-labelledby="portal-solicitudes">
      <EncabezadoPagina
        id="portal-solicitudes"
        etiqueta="MI PORTAL"
        titulo="Citas y pedidos nuevos"
        descripcion="Pide una cita o cuéntanos qué prenda quieres; recepción revisará tu solicitud."
      />
      <div className="fc-portal__grid">
        <form className="fc-card" onSubmit={enviar}>
          <h2 className="h5 fc-portal__titulo-seccion">Nueva solicitud</h2>
          <fieldset className="mb-3">
            <legend className="form-label fs-6">¿Qué necesitas?</legend>
            <div className="form-check">
              <input
                id="tipo-cita"
                className="form-check-input"
                type="radio"
                name="tipo"
                checked={tipo === "CITA"}
                onChange={() => setTipo("CITA")}
              />
              <label htmlFor="tipo-cita" className="form-check-label">
                Una cita (medidas, prueba o consulta)
              </label>
            </div>
            <div className="form-check">
              <input
                id="tipo-pedido"
                className="form-check-input"
                type="radio"
                name="tipo"
                checked={tipo === "NUEVO_PEDIDO"}
                onChange={() => setTipo("NUEVO_PEDIDO")}
              />
              <label htmlFor="tipo-pedido" className="form-check-label">
                Un pedido nuevo
              </label>
            </div>
          </fieldset>
          <label htmlFor="descripcion-solicitud" className="form-label">
            Cuéntanos qué necesitas
          </label>
          <textarea
            id="descripcion-solicitud"
            className="form-control mb-3"
            rows={4}
            maxLength={1000}
            required
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
          />
          <label htmlFor="fecha-solicitud" className="form-label">
            Fecha preferida (opcional)
          </label>
          <input
            id="fecha-solicitud"
            type="date"
            className="form-control mb-3"
            value={fechaPreferida}
            onChange={(e) => setFechaPreferida(e.target.value)}
          />
          <label htmlFor="foto-solicitud" className="form-label">
            Foto de referencia (opcional, JPG, PNG o WebP de hasta 2 MB)
          </label>
          <input
            id="foto-solicitud"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="form-control mb-3"
            onChange={(e) => setFoto(e.target.files?.[0] ?? null)}
          />
          {error && (
            <Aviso tono="error" role="alert">
              {error}
            </Aviso>
          )}
          {exito && (
            <Aviso tono="exito" icono="cheque" role="status">
              {exito}
            </Aviso>
          )}
          <button
            type="submit"
            className="btn fc-btn-morado"
            disabled={enviando}
          >
            {enviando ? "Enviando…" : "Enviar solicitud"}
          </button>
        </form>
        <section className="fc-card" aria-labelledby="mis-solicitudes">
          <h2 id="mis-solicitudes" className="h5 fc-portal__titulo-seccion">
            Mis solicitudes
          </h2>
          {solicitudes?.length === 0 && <p>Aún no has enviado solicitudes.</p>}
          <ul className="list-unstyled mb-0">
            {solicitudes?.map((solicitud) => (
              <li key={solicitud.id} className="fc-portal__solicitud">
                <div className="d-flex justify-content-between gap-2">
                  <strong>
                    {solicitud.tipo === "CITA" ? "Cita" : "Pedido nuevo"}
                  </strong>
                  <span
                    className={`fc-portal__chip fc-portal__chip--${solicitud.estado.toLowerCase()}`}
                  >
                    {ESTADO[solicitud.estado]}
                  </span>
                </div>
                <p className="mb-1">{solicitud.descripcion}</p>
                <small>
                  Enviada el {fecha(solicitud.creada_en)}
                  {solicitud.fecha_preferida &&
                    ` · fecha preferida ${fecha(solicitud.fecha_preferida)}`}
                </small>
                {solicitud.respuesta && (
                  <p className="mb-0 mt-1">
                    <em>Respuesta del taller:</em> {solicitud.respuesta}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </section>
  );
}
