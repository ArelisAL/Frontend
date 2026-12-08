import { useEffect, useState } from "react";
import { listarClientes, type Cliente, type Prenda } from "../api/clientes";
import { extraerMensajeError } from "../api/errores";
import {
  asignarCosturera,
  editarPedido,
  eliminarPedido,
  listarCosturerasDisponibles,
  listarPrendasPedidos,
  type CostureraDisponible,
  type Pedido,
} from "../api/pedidos";
import Aviso from "../components/Aviso";
import IconoFC from "../components/IconoFC";

/**
 * Editar, asignar y eliminar un pedido desde recepción o administración.
 *
 * Decisiones de la cliente (01/12/2026). La API decide qué se permite: un
 * pedido entregado no se edita; prenda, clienta y costurera solo cambian
 * mientras siga «Pendiente» (la clienta, además, sin abonos); y solo se
 * elimina uno «Pendiente» sin abonos.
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
  const [prenda, setPrenda] = useState(String(pedido.prenda));
  const [cliente, setCliente] = useState(String(pedido.cliente));
  const [costureraEditada, setCostureraEditada] = useState(
    pedido.costurera === null ? "" : String(pedido.costurera),
  );
  const [prendas, setPrendas] = useState<Prenda[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [busquedaCliente, setBusquedaCliente] = useState("");
  const [costureras, setCostureras] = useState<CostureraDisponible[]>([]);
  const [costurera, setCosturera] = useState("");
  const [confirmandoBorrado, setConfirmandoBorrado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setFecha(pedido.fecha_entrega);
    setDescripcion(pedido.descripcion);
    setPrenda(String(pedido.prenda));
    setCliente(String(pedido.cliente));
    setCostureraEditada(
      pedido.costurera === null ? "" : String(pedido.costurera),
    );
    setConfirmandoBorrado(false);
    setError(null);
  }, [
    pedido.codigo,
    pedido.fecha_entrega,
    pedido.descripcion,
    pedido.prenda,
    pedido.cliente,
    pedido.costurera,
  ]);

  const entregado = pedido.estado === "ENTREGADO";
  const pendiente = pedido.estado === "PENDIENTE";
  const sinAsignar = pedido.costurera === null;
  // En «Pendiente» la costurera se elige en el formulario de edición; después
  // solo queda asignar si el pedido sigue sin costurera.
  const necesitaCostureras = pendiente || (sinAsignar && !entregado);

  useEffect(() => {
    if (!necesitaCostureras) return;
    listarCosturerasDisponibles()
      .then(setCostureras)
      .catch((e: unknown) => setError(extraerMensajeError(e)));
  }, [necesitaCostureras]);

  useEffect(() => {
    if (!pendiente) return;
    listarPrendasPedidos()
      .then((pagina) => setPrendas(pagina.results))
      .catch((e: unknown) => setError(extraerMensajeError(e)));
  }, [pendiente]);

  useEffect(() => {
    if (!pendiente) return;
    listarClientes(busquedaCliente)
      .then((pagina) => setClientes(pagina.results))
      .catch((e: unknown) => setError(extraerMensajeError(e)));
  }, [pendiente, busquedaCliente]);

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

  function cambios() {
    const datos: Parameters<typeof editarPedido>[1] = {
      fecha_entrega: fecha,
      descripcion,
    };
    if (!pendiente) return datos;
    if (prenda && Number(prenda) !== pedido.prenda)
      datos.prenda = Number(prenda);
    if (cliente && Number(cliente) !== pedido.cliente)
      datos.cliente = Number(cliente);
    const nuevaCosturera = costureraEditada ? Number(costureraEditada) : null;
    if (nuevaCosturera !== pedido.costurera) datos.costurera = nuevaCosturera;
    return datos;
  }

  // El cliente actual siempre aparece en la lista aunque no salga en la
  // búsqueda, para no perderlo al filtrar.
  const opcionesCliente = clientes.some((item) => item.id === pedido.cliente)
    ? clientes
    : [
        { id: pedido.cliente, nombre: pedido.cliente_nombre } as Cliente,
        ...clientes,
      ];
  const opcionesPrenda = prendas.some((item) => item.id === pedido.prenda)
    ? prendas
    : [
        {
          id: pedido.prenda,
          nombre: pedido.prenda_nombre,
          codigo: "",
          categoria: pedido.categoria_codigo,
        },
        ...prendas,
      ];
  const opcionesCosturera =
    pedido.costurera === null ||
    costureras.some((item) => item.id === pedido.costurera)
      ? costureras
      : [
          {
            id: pedido.costurera,
            nombre: pedido.costurera_nombre ?? "Costurera actual",
          },
          ...costureras,
        ];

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
              await editarPedido(pedido.codigo, cambios());
              await onActualizado("Pedido actualizado.");
            });
          }}
        >
          {pendiente ? (
            <>
              <div>
                <label className="form-label" htmlFor="editar-buscar-cliente">
                  Buscar clienta
                </label>
                <input
                  id="editar-buscar-cliente"
                  className="form-control"
                  value={busquedaCliente}
                  onChange={(e) => setBusquedaCliente(e.target.value)}
                  placeholder="Nombre, teléfono o correo"
                />
              </div>
              <div>
                <label className="form-label" htmlFor="editar-cliente-pedido">
                  Clienta
                </label>
                <select
                  id="editar-cliente-pedido"
                  className="form-select"
                  value={cliente}
                  onChange={(e) => setCliente(e.target.value)}
                  required
                >
                  {opcionesCliente.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.nombre}
                    </option>
                  ))}
                </select>
              </div>
              <div className="fc-form__fila">
                <div>
                  <label className="form-label" htmlFor="editar-prenda-pedido">
                    Prenda
                  </label>
                  <select
                    id="editar-prenda-pedido"
                    className="form-select"
                    value={prenda}
                    onChange={(e) => setPrenda(e.target.value)}
                    required
                  >
                    {opcionesPrenda.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.nombre}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    className="form-label"
                    htmlFor="editar-costurera-pedido"
                  >
                    Costurera
                  </label>
                  <select
                    id="editar-costurera-pedido"
                    className="form-select"
                    value={costureraEditada}
                    onChange={(e) => setCostureraEditada(e.target.value)}
                  >
                    <option value="">Sin asignar</option>
                    {opcionesCosturera.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          ) : (
            <p className="fc-ayuda">
              El pedido ya avanzó: la clienta, la prenda y la costurera ya no se
              cambian. Puedes corregir la fecha y la descripción.
            </p>
          )}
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

      {sinAsignar && !entregado && !pendiente && (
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

      {pendiente && (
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
