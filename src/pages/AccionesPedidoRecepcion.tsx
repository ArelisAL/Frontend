import { useEffect, useState } from "react";
import { extraerMensajeError } from "../api/errores";
import {
  asignarCosturera,
  editarPedido,
  eliminarPedido,
  listarCosturerasDisponibles,
  type CostureraDisponible,
  type Pedido,
} from "../api/pedidos";
import Aviso from "../components/Aviso";
import IconoFC from "../components/IconoFC";

/**
 * Editar, asignar y eliminar un pedido desde recepción o administración.
 *
 * Decisión de la cliente (01/12/2026). La API decide qué se permite: un
 * pedido entregado no se edita, y solo se elimina uno «Pendiente» sin abonos.
 */
export default function AccionesPedidoRecepcion({
  pedido,
  onActualizado,
  onEliminado,
}: {
  pedido: Pedido;
  onActualizado: (mensaje: string) => Promise<void> | void;
  onEliminado: (codigo: string) => Promise<void> | void;
}) {
  const [fecha, setFecha] = useState(pedido.fecha_entrega);
  const [descripcion, setDescripcion] = useState(pedido.descripcion);
  const [costureras, setCostureras] = useState<CostureraDisponible[]>([]);
  const [costurera, setCosturera] = useState("");
  const [confirmandoBorrado, setConfirmandoBorrado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setFecha(pedido.fecha_entrega);
    setDescripcion(pedido.descripcion);
    setConfirmandoBorrado(false);
    setError(null);
  }, [pedido.codigo, pedido.fecha_entrega, pedido.descripcion]);

  const sinAsignar = pedido.costurera === null;
  useEffect(() => {
    if (!sinAsignar) return;
    listarCosturerasDisponibles()
      .then(setCostureras)
      .catch((e: unknown) => setError(extraerMensajeError(e)));
  }, [sinAsignar]);

  async function ejecutar(accion: () => Promise<void>) {
    setEnviando(true);
    setError(null);
    try {
      await accion();
    } catch (e) {
      setError(extraerMensajeError(e));
    } finally {
      setEnviando(false);
    }
  }

  const entregado = pedido.estado === "ENTREGADO";

  return (
    <section className="fc-card" aria-label="Editar pedido">
      <div className="fc-card__titulo">
        <IconoFC nombre="editar" size={20} />
        <h3>Editar pedido</h3>
      </div>
      {error && (
        <Aviso tono="error" role="alert">
          {error}
        </Aviso>
      )}
      {entregado ? (
        <p className="fc-ayuda">Un pedido entregado ya no se modifica.</p>
      ) : (
        <form
          className="fc-form"
          onSubmit={(e) => {
            e.preventDefault();
            void ejecutar(async () => {
              await editarPedido(pedido.codigo, {
                fecha_entrega: fecha,
                descripcion,
              });
              await onActualizado("Pedido actualizado.");
            });
          }}
        >
          <div>
            <label className="form-label" htmlFor="editar-fecha-pedido">
              Fecha de entrega
            </label>
            <input
              id="editar-fecha-pedido"
              type="date"
              className="form-control"
              value={fecha}
              min={new Date().toLocaleDateString("en-CA")}
              onChange={(e) => setFecha(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="form-label" htmlFor="editar-descripcion-pedido">
              Descripción
            </label>
            <textarea
              id="editar-descripcion-pedido"
              className="form-control"
              rows={2}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
            />
          </div>
          <div className="fc-form__acciones">
            <button className="btn btn-primary" disabled={enviando}>
              Guardar cambios
            </button>
          </div>
        </form>
      )}

      {sinAsignar && !entregado && (
        <form
          className="fc-form mt-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!costurera) return;
            void ejecutar(async () => {
              await asignarCosturera(pedido.codigo, Number(costurera));
              setCosturera("");
              await onActualizado("Costurera asignada.");
            });
          }}
        >
          <div>
            <label className="form-label" htmlFor="asignar-costurera">
              Asignar costurera
            </label>
            <select
              id="asignar-costurera"
              className="form-select"
              value={costurera}
              onChange={(e) => setCosturera(e.target.value)}
              required
            >
              <option value="">Selecciona una costurera</option>
              {costureras.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nombre}
                </option>
              ))}
            </select>
          </div>
          <div className="fc-form__acciones">
            <button className="btn btn-primary" disabled={enviando}>
              Asignar
            </button>
          </div>
        </form>
      )}

      {pedido.estado === "PENDIENTE" && (
        <div className="mt-3">
          {!confirmandoBorrado ? (
            <button
              type="button"
              className="btn btn-outline-danger"
              disabled={enviando}
              onClick={() => setConfirmandoBorrado(true)}
            >
              Eliminar pedido
            </button>
          ) : (
            <Aviso tono="error" role="alert">
              <p className="mb-2">
                ¿Eliminar {pedido.codigo}? Se borran también sus prendas
                cotizadas y consumos sin confirmar. No se puede deshacer.
              </p>
              <div className="fc-form__acciones">
                <button
                  type="button"
                  className="btn btn-danger"
                  disabled={enviando}
                  onClick={() =>
                    void ejecutar(async () => {
                      await eliminarPedido(pedido.codigo);
                      await onEliminado(pedido.codigo);
                    })
                  }
                >
                  Sí, eliminar
                </button>
                <button
                  type="button"
                  className="btn btn-outline-primary"
                  onClick={() => setConfirmandoBorrado(false)}
                >
                  Cancelar
                </button>
              </div>
            </Aviso>
          )}
        </div>
      )}
    </section>
  );
}
