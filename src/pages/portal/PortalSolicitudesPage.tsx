import { useEffect, useState, type FormEvent } from "react";
import { extraerMensajeError } from "../../api/errores";
import {
  crearSolicitud,
  listarMisSolicitudes,
  listarServiciosReferenciales,
  obtenerFotoMiSolicitud,
  type ServicioReferencial,
  type Solicitud,
  type TipoSolicitud,
} from "../../api/portal";
import Aviso from "../../components/Aviso";
import EncabezadoPagina from "../../components/EncabezadoPagina";
import { dinero, fecha } from "./formato";

const ESTADO: Record<string, string> = {
  PENDIENTE: "En revisión",
  APROBADA: "Aprobada",
  RECHAZADA: "No aprobada",
};

const TIPOS: { valor: TipoSolicitud; texto: string; corto: string }[] = [
  {
    valor: "COTIZACION",
    texto: "Cotizar un diseño (envía las imágenes de lo que deseas)",
    corto: "Cotización",
  },
  {
    valor: "CITA",
    texto: "Una cita (medidas, prueba o consulta)",
    corto: "Cita",
  },
  { valor: "NUEVO_PEDIDO", texto: "Un pedido nuevo", corto: "Pedido nuevo" },
];
const MAX_IMAGENES = 5;

function ImagenSolicitud({ id, fotoId }: { id: number; fotoId: number }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    obtenerFotoMiSolicitud(id, fotoId)
      .then((datos) => setSrc(datos.imagen))
      .catch(() => setSrc(null));
  }, [id, fotoId]);
  return src ? (
    <img src={src} alt="Imagen que enviaste" className="fc-portal__miniatura" />
  ) : null;
}

export default function PortalSolicitudesPage() {
  const [solicitudes, setSolicitudes] = useState<Solicitud[] | null>(null);
  const [servicios, setServicios] = useState<ServicioReferencial[]>([]);
  const [tipo, setTipo] = useState<TipoSolicitud>("COTIZACION");
  const [descripcion, setDescripcion] = useState("");
  const [fechaPreferida, setFechaPreferida] = useState("");
  const [servicio, setServicio] = useState("");
  const [fotos, setFotos] = useState<File[]>([]);
  const [vistas, setVistas] = useState<string[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exito, setExito] = useState<string | null>(null);

  function cargar() {
    listarMisSolicitudes()
      .then((pagina) => setSolicitudes(pagina.results))
      .catch((e) => setError(extraerMensajeError(e)));
  }

  useEffect(() => {
    cargar();
    listarServiciosReferenciales()
      .then(setServicios)
      .catch(() => setServicios([]));
  }, []);

  useEffect(() => {
    const urls = fotos.map((foto) =>
      typeof URL.createObjectURL === "function"
        ? URL.createObjectURL(foto)
        : "",
    );
    setVistas(urls);
    return () => urls.forEach((url) => url && URL.revokeObjectURL?.(url));
  }, [fotos]);

  function agregarFotos(lista: FileList | null) {
    if (!lista) return;
    setFotos((actuales) =>
      [...actuales, ...Array.from(lista)].slice(0, MAX_IMAGENES),
    );
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (tipo === "COTIZACION" && fotos.length === 0) {
      setError("Adjunta al menos una imagen del diseño que deseas.");
      return;
    }
    setEnviando(true);
    setError(null);
    setExito(null);
    try {
      await crearSolicitud({
        tipo,
        descripcion,
        fecha_preferida: fechaPreferida || undefined,
        servicio: servicio ? Number(servicio) : null,
        fotos,
      });
      setDescripcion("");
      setFechaPreferida("");
      setServicio("");
      setFotos([]);
      setExito(
        tipo === "COTIZACION"
          ? "Enviamos tu diseño a recepción. Verás aquí la cotización cuando te respondan."
          : "Recibimos tu solicitud. Recepción te responderá pronto.",
      );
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
        titulo="Cotizaciones, citas y pedidos"
        descripcion="Envía las imágenes del diseño que deseas para que recepción lo cotice, o pide una cita."
      />
      <div className="fc-portal__grid">
        <form className="fc-card" onSubmit={enviar}>
          <h2 className="h5 fc-portal__titulo-seccion">Nueva solicitud</h2>
          <fieldset className="mb-3">
            <legend className="form-label fs-6">¿Qué necesitas?</legend>
            {TIPOS.map((opcion) => (
              <div className="form-check" key={opcion.valor}>
                <input
                  id={`tipo-${opcion.valor}`}
                  className="form-check-input"
                  type="radio"
                  name="tipo"
                  checked={tipo === opcion.valor}
                  onChange={() => setTipo(opcion.valor)}
                />
                <label
                  htmlFor={`tipo-${opcion.valor}`}
                  className="form-check-label"
                >
                  {opcion.texto}
                </label>
              </div>
            ))}
          </fieldset>
          <label htmlFor="descripcion-solicitud" className="form-label">
            {tipo === "COTIZACION"
              ? "Describe el diseño (tela, color, talla, para cuándo)"
              : "Cuéntanos qué necesitas"}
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
          {tipo !== "CITA" && servicios.length > 0 && (
            <>
              <label htmlFor="servicio-solicitud" className="form-label">
                Tipo de servicio (opcional)
              </label>
              <select
                id="servicio-solicitud"
                className="form-select mb-3"
                value={servicio}
                onChange={(e) => setServicio(e.target.value)}
              >
                <option value="">No lo sé todavía</option>
                {servicios.map((opcion) => (
                  <option key={opcion.id} value={opcion.id}>
                    {opcion.categoria} · {opcion.nombre}
                  </option>
                ))}
              </select>
            </>
          )}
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
          <label htmlFor="fotos-solicitud" className="form-label">
            {tipo === "COTIZACION"
              ? "Imágenes del diseño (obligatorio, hasta 5)"
              : "Imágenes de referencia (opcional, hasta 5)"}
          </label>
          <input
            id="fotos-solicitud"
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            className="form-control mb-1"
            disabled={fotos.length >= MAX_IMAGENES}
            onChange={(e) => {
              agregarFotos(e.target.files);
              e.target.value = "";
            }}
          />
          <p className="small mb-2">JPG, PNG o WebP de hasta 2 MB cada una.</p>
          {fotos.length > 0 && (
            <ul className="list-unstyled fc-portal__vistas mb-3">
              {fotos.map((foto, indice) => (
                <li key={`${foto.name}-${indice}`}>
                  {vistas[indice] && (
                    <img
                      src={vistas[indice]}
                      alt={`Imagen ${indice + 1} del diseño`}
                      className="fc-portal__miniatura"
                    />
                  )}
                  <button
                    type="button"
                    className="btn btn-outline-danger btn-sm"
                    onClick={() =>
                      setFotos((actuales) =>
                        actuales.filter((_, i) => i !== indice),
                      )
                    }
                    aria-label={`Quitar ${foto.name}`}
                  >
                    Quitar
                  </button>
                </li>
              ))}
            </ul>
          )}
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
            {enviando
              ? "Enviando…"
              : tipo === "COTIZACION"
                ? "Enviar para cotizar"
                : "Enviar solicitud"}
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
                    {TIPOS.find((t) => t.valor === solicitud.tipo)?.corto ??
                      solicitud.tipo}
                    {solicitud.servicio_nombre &&
                      ` · ${solicitud.servicio_nombre}`}
                  </strong>
                  <span
                    className={`fc-portal__chip fc-portal__chip--${solicitud.estado.toLowerCase()}`}
                  >
                    {ESTADO[solicitud.estado]}
                  </span>
                </div>
                <p className="mb-1">{solicitud.descripcion}</p>
                {solicitud.fotos.length > 0 && (
                  <div className="fc-portal__vistas mb-1">
                    {solicitud.fotos.map((foto) => (
                      <ImagenSolicitud
                        key={foto.id}
                        id={solicitud.id}
                        fotoId={foto.id}
                      />
                    ))}
                  </div>
                )}
                <small>
                  Enviada el {fecha(solicitud.creada_en)}
                  {solicitud.fecha_preferida &&
                    ` · fecha preferida ${fecha(solicitud.fecha_preferida)}`}
                </small>
                {solicitud.monto_cotizado && (
                  <p className="mb-0 mt-1 fc-portal__cotizado">
                    Cotización del taller:{" "}
                    <strong>{dinero(solicitud.monto_cotizado)}</strong>
                  </p>
                )}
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
