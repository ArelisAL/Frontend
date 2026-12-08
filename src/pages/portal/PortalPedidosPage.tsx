import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { extraerMensajeError } from "../../api/errores";
import { listarMisPedidos, type PedidoPortal } from "../../api/portal";
import Aviso from "../../components/Aviso";
import EncabezadoPagina from "../../components/EncabezadoPagina";
import InsigniaEstado from "../../components/InsigniaEstado";
import { fecha, NOMBRE_ESTADO } from "./formato";

export default function PortalPedidosPage() {
  const [pedidos, setPedidos] = useState<PedidoPortal[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listarMisPedidos()
      .then((pagina) => setPedidos(pagina.results))
      .catch((e) => setError(extraerMensajeError(e)));
  }, []);

  return (
    <section aria-labelledby="portal-pedidos">
      <EncabezadoPagina
        id="portal-pedidos"
        etiqueta="MI PORTAL"
        titulo="Mis pedidos"
        descripcion="Revisa el estado de tus prendas, la fecha prometida y tu saldo."
      />
      {error && (
        <Aviso tono="error" role="alert">
          {error}
        </Aviso>
      )}
      {pedidos === null && !error && <p aria-live="polite">Cargando…</p>}
      {pedidos?.length === 0 && (
        <Aviso tono="neutro">Todavía no tienes pedidos registrados.</Aviso>
      )}
      <div className="fc-portal__tarjetas">
        {pedidos?.map((pedido) => (
          <Link
            key={pedido.codigo}
            to={`/portal/pedidos/${pedido.codigo}`}
            className="fc-portal__tarjeta"
          >
            <div className="d-flex justify-content-between gap-2 align-items-start">
              <strong>{pedido.prenda}</strong>
              <InsigniaEstado estado={pedido.estado} />
            </div>
            <small className="fc-portal__codigo">{pedido.codigo}</small>
            <span>
              {pedido.estado === "ENTREGADO"
                ? `Entregado el ${fecha(pedido.entregado_en)}`
                : `Fecha prometida: ${fecha(pedido.fecha_entrega)}`}
            </span>
            <span className="fc-portal__estado-texto">
              {NOMBRE_ESTADO[pedido.estado] ?? pedido.estado_display}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
