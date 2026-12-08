import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { extraerMensajeError } from "../../api/errores";
import { obtenerComprobante, type Comprobante } from "../../api/portal";
import logo from "../../assets/logo-fran-costuras.png";
import Aviso from "../../components/Aviso";
import { dinero, fecha } from "./formato";

/* Comprobante de un abono, listo para imprimir o guardar como PDF desde el
 * navegador. No es una factura electrónica (fuera de alcance, AGENTS.md §6). */
export default function PortalComprobantePage() {
  const { codigo = "", pagoId = "" } = useParams();
  const [comprobante, setComprobante] = useState<Comprobante | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    obtenerComprobante(codigo, Number(pagoId))
      .then(setComprobante)
      .catch((e) => setError(extraerMensajeError(e)));
  }, [codigo, pagoId]);

  return (
    <section aria-labelledby="titulo-comprobante">
      <p className="mb-2 fc-portal__no-imprimir">
        <Link to={`/portal/pedidos/${codigo}`}>← Volver al pedido</Link>
      </p>
      {error && (
        <Aviso tono="error" role="alert">
          {error}
        </Aviso>
      )}
      {!comprobante && !error && <p aria-live="polite">Cargando…</p>}
      {comprobante && (
        <article className="fc-portal__comprobante">
          <img
            src={logo}
            alt="Fran-Costuras — Diseña, Cose, Crea"
            className="fc-portal__comprobante-logo"
          />
          <h1 id="titulo-comprobante" className="h4">
            Comprobante de abono
          </h1>
          <p className="mb-3">N.º {comprobante.numero}</p>
          <dl className="fc-portal__datos">
            <dt>Cliente</dt>
            <dd>{comprobante.cliente}</dd>
            <dt>Pedido</dt>
            <dd>
              {comprobante.codigo_pedido} · {comprobante.prenda}
            </dd>
            <dt>Fecha</dt>
            <dd>{fecha(comprobante.fecha)}</dd>
            <dt>Monto abonado</dt>
            <dd className="fs-5">
              <strong>{dinero(comprobante.monto)}</strong>
            </dd>
            <dt>Total del pedido</dt>
            <dd>{dinero(comprobante.total_pedido)}</dd>
            <dt>Pagado a la fecha</dt>
            <dd>{dinero(comprobante.pagado_a_la_fecha)}</dd>
            <dt>Saldo después de este abono</dt>
            <dd>{dinero(comprobante.saldo_despues)}</dd>
          </dl>
          <p className="small mb-0">
            Documento informativo del taller; no reemplaza una factura.
          </p>
          <button
            type="button"
            className="btn fc-btn-morado mt-3 fc-portal__no-imprimir"
            onClick={() => window.print()}
          >
            Imprimir o guardar PDF
          </button>
        </article>
      )}
    </section>
  );
}
