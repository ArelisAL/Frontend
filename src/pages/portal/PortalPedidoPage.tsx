import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { extraerMensajeError } from "../../api/errores";
import {
  obtenerCotizacion,
  obtenerEstadoCuenta,
  obtenerFotoMiPedido,
  obtenerMiPedido,
  responderCotizacion,
  type Cotizacion,
  type DecisionCotizacion,
  type EstadoCuenta,
  type PedidoPortalDetalle,
} from "../../api/portal";
import Aviso from "../../components/Aviso";
import EncabezadoPagina from "../../components/EncabezadoPagina";
import InsigniaEstado from "../../components/InsigniaEstado";
import { dinero, fecha, NOMBRE_ESTADO } from "./formato";

function FotoTrabajo({ codigo, fotoId }: { codigo: string; fotoId: number }) {
  const [src, setSrc] = useState<string | null>(null);
  const [fallo, setFallo] = useState(false);
  useEffect(() => {
    obtenerFotoMiPedido(codigo, fotoId)
      .then((datos) => setSrc(datos.imagen))
      .catch(() => setFallo(true));
  }, [codigo, fotoId]);
  if (fallo) return <span className="text-muted">Foto no disponible</span>;
  if (!src) return <span className="text-muted">Cargando foto…</span>;
  return (
    <img
      src={src}
      alt={`Foto de tu prenda, pedido ${codigo}`}
      className="fc-portal__foto"
    />
  );
}

function SeccionCotizacion({
  codigo,
  cotizacion,
  onRespondida,
}: {
  codigo: string;
  cotizacion: Cotizacion;
  onRespondida: (nueva: Cotizacion) => void;
}) {
  const [comentario, setComentario] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function responder(decision: DecisionCotizacion) {
    const texto =
      decision === "ACEPTADA"
        ? "¿Confirmas que aceptas esta cotización?"
        : "¿Confirmas que rechazas esta cotización?";
    if (!window.confirm(texto)) return;
    setEnviando(true);
    setError(null);
    try {
      onRespondida(await responderCotizacion(codigo, decision, comentario));
    } catch (e) {
      setError(extraerMensajeError(e));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="fc-card" aria-labelledby="titulo-cotizacion">
      <h2 id="titulo-cotizacion" className="h5 fc-portal__titulo-seccion">
        Cotización
      </h2>
      {cotizacion.lineas.length === 0 ? (
        <p className="mb-0">El taller todavía está preparando tu cotización.</p>
      ) : (
        <>
          <ul className="list-unstyled fc-portal__lineas">
            {cotizacion.lineas.map((linea, indice) => (
              <li key={indice}>
                <span>
                  {linea.cantidad} × {linea.servicio}
                  {linea.detalle && <small> · {linea.detalle}</small>}
                </span>
                <strong>{dinero(linea.subtotal)}</strong>
              </li>
            ))}
          </ul>
          <p className="fc-portal__total">
            <span>{cotizacion.cerrada ? "Total" : "Total provisional"}</span>
            <strong>{dinero(cotizacion.total)}</strong>
          </p>
          <p className="small mb-2">{cotizacion.nota}</p>
        </>
      )}
      {!cotizacion.cerrada && cotizacion.lineas.length > 0 && (
        <Aviso tono="neutro">
          Podrás aceptar o rechazar la cotización cuando recepción cierre el
          total.
        </Aviso>
      )}
      {cotizacion.respuesta && (
        <Aviso
          tono={
            cotizacion.respuesta.decision === "ACEPTADA" ? "exito" : "neutro"
          }
          icono="cheque"
        >
          {cotizacion.respuesta.decision === "ACEPTADA"
            ? "Aceptaste"
            : "Rechazaste"}{" "}
          esta cotización el {fecha(cotizacion.respuesta.respondida_en)}.
          {cotizacion.respuesta.comentario &&
            ` Tu comentario: «${cotizacion.respuesta.comentario}».`}
        </Aviso>
      )}
      {cotizacion.puede_responder && (
        <div className="mt-2">
          <label htmlFor="comentario-cotizacion" className="form-label">
            Comentario para el taller (opcional)
          </label>
          <textarea
            id="comentario-cotizacion"
            className="form-control mb-2"
            maxLength={500}
            rows={2}
            value={comentario}
            onChange={(e) => setComentario(e.target.value)}
            disabled={enviando}
          />
          {error && (
            <Aviso tono="error" role="alert">
              {error}
            </Aviso>
          )}
          <div className="d-flex flex-wrap gap-2">
            <button
              type="button"
              className="btn fc-btn-morado"
              onClick={() => void responder("ACEPTADA")}
              disabled={enviando}
            >
              Aceptar cotización
            </button>
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={() => void responder("RECHAZADA")}
              disabled={enviando}
            >
              Rechazar
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function SeccionPagos({
  codigo,
  cuenta,
}: {
  codigo: string;
  cuenta: EstadoCuenta;
}) {
  return (
    <section className="fc-card" aria-labelledby="titulo-pagos">
      <h2 id="titulo-pagos" className="h5 fc-portal__titulo-seccion">
        Saldo y pagos
      </h2>
      {!cuenta.total_cerrado ? (
        <p>El total de tu pedido todavía no está cerrado.</p>
      ) : (
        <dl className="fc-portal__cifras">
          <div>
            <dt>Total</dt>
            <dd>{dinero(cuenta.total)}</dd>
          </div>
          <div>
            <dt>Pagado</dt>
            <dd>{dinero(cuenta.pagado)}</dd>
          </div>
          <div>
            <dt>Pendiente</dt>
            <dd className="fc-portal__saldo">{dinero(cuenta.saldo)}</dd>
          </div>
        </dl>
      )}
      {!cuenta.anticipo_definido && (
        <p className="small">
          El taller aún no ha definido un anticipo obligatorio; los abonos se
          registran en recepción.
        </p>
      )}
      {cuenta.abonos.length > 0 && (
        <ul className="list-unstyled fc-portal__lineas mb-0">
          {cuenta.abonos.map((abono, indice) => (
            <li key={abono.id}>
              <span>
                {indice === 0 ? "Primer abono" : "Abono"} · {fecha(abono.fecha)}
              </span>
              <span className="d-flex gap-2 align-items-center">
                <strong>{dinero(abono.monto)}</strong>
                <Link
                  to={`/portal/pedidos/${codigo}/comprobante/${abono.id}`}
                  className="small"
                >
                  Comprobante
                </Link>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function PortalPedidoPage() {
  const { codigo = "" } = useParams();
  const [pedido, setPedido] = useState<PedidoPortalDetalle | null>(null);
  const [cotizacion, setCotizacion] = useState<Cotizacion | null>(null);
  const [cuenta, setCuenta] = useState<EstadoCuenta | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
    Promise.all([
      obtenerMiPedido(codigo),
      obtenerCotizacion(codigo),
      obtenerEstadoCuenta(codigo),
    ])
      .then(([p, c, s]) => {
        setPedido(p);
        setCotizacion(c);
        setCuenta(s);
      })
      .catch((e) => setError(extraerMensajeError(e)));
  }, [codigo]);

  if (error)
    return (
      <>
        <Aviso tono="error" role="alert">
          {error}
        </Aviso>
        <Link to="/portal">Volver a mis pedidos</Link>
      </>
    );
  if (!pedido || !cotizacion || !cuenta)
    return <p aria-live="polite">Cargando pedido…</p>;

  return (
    <section aria-labelledby="portal-pedido">
      <p className="mb-2">
        <Link to="/portal">← Mis pedidos</Link>
      </p>
      <EncabezadoPagina
        id="portal-pedido"
        etiqueta={`PEDIDO ${pedido.codigo}`}
        titulo={pedido.prenda}
        descripcion={pedido.descripcion || undefined}
        acciones={<InsigniaEstado estado={pedido.estado} />}
      />
      <div className="fc-portal__grid">
        <section className="fc-card" aria-labelledby="titulo-estado">
          <h2 id="titulo-estado" className="h5 fc-portal__titulo-seccion">
            Estado
          </h2>
          <p className="fs-5 mb-1">
            {NOMBRE_ESTADO[pedido.estado] ?? pedido.estado_display}
          </p>
          <p>
            {pedido.estado === "ENTREGADO"
              ? `Entregado el ${fecha(pedido.entregado_en)}`
              : `Fecha prometida: ${fecha(pedido.fecha_entrega)}`}
          </p>
          {pedido.historial.length > 0 && (
            <ol className="fc-portal__historial">
              {pedido.historial.map((cambio, indice) => (
                <li key={indice}>
                  {NOMBRE_ESTADO[cambio.estado_nuevo] ?? cambio.estado_nuevo} ·{" "}
                  {fecha(cambio.fecha_hora)}
                </li>
              ))}
            </ol>
          )}
        </section>
        <section className="fc-card" aria-labelledby="titulo-fotos">
          <h2 id="titulo-fotos" className="h5 fc-portal__titulo-seccion">
            Fotos de tu prenda
          </h2>
          {pedido.fotos.length === 0 ? (
            <p className="mb-0">
              Aquí verás las fotos cuando el taller avance con tu prenda.
            </p>
          ) : (
            <div className="fc-portal__fotos">
              {pedido.fotos.map((foto) => (
                <FotoTrabajo
                  key={foto.id}
                  codigo={pedido.codigo}
                  fotoId={foto.id}
                />
              ))}
            </div>
          )}
        </section>
        <SeccionCotizacion
          codigo={pedido.codigo}
          cotizacion={cotizacion}
          onRespondida={setCotizacion}
        />
        <SeccionPagos codigo={pedido.codigo} cuenta={cuenta} />
      </div>
    </section>
  );
}
