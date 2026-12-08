import AccesoPortalCliente from "../components/AccesoPortalCliente";
import { useEffect, useState } from "react";
import {
  crearCliente,
  editarCliente,
  eliminarCliente,
  listarClientes,
  listarMedidasCliente,
  GENEROS_CLIENTE,
  type Cliente,
  type GeneroCliente,
  type Medida,
} from "../api/clientes";
import { extraerMensajeError } from "../api/errores";
import Aviso from "../components/Aviso";
import EncabezadoPagina from "../components/EncabezadoPagina";
import IconoFC from "../components/IconoFC";

/**
 * Clientes de recepción y administración.
 *
 * Decisión de la cliente (01/12/2026): solo la costurera toma medidas (desde
 * el pedido asignado, en la web o en la app). Aquí se consultan las tomas, y
 * la recepcionista registra, corrige y elimina clientes.
 */
export default function ClientesPage() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [totalClientes, setTotalClientes] = useState(0);
  const [paginaClientes, setPaginaClientes] = useState(1);
  const [historial, setHistorial] = useState<Medida[]>([]);
  const [paginaHistorial, setPaginaHistorial] = useState(1);
  const [totalMedidas, setTotalMedidas] = useState(0);
  const [seleccionado, setSeleccionado] = useState<number | null>(null);
  const [busqueda, setBusqueda] = useState("");
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [correo, setCorreo] = useState("");
  const [genero, setGenero] = useState<GeneroCliente | "">("");
  const [edicion, setEdicion] = useState<{
    nombre: string;
    telefono: string;
    correo: string;
    genero: GeneroCliente | "";
  }>({
    nombre: "",
    telefono: "",
    correo: "",
    genero: "",
  });
  const [confirmandoBorrado, setConfirmandoBorrado] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);

  async function cargarClientes(texto = busqueda, numeroPagina = 1) {
    const pagina = await listarClientes(texto, numeroPagina);
    setClientes(pagina.results);
    setTotalClientes(pagina.count);
    setPaginaClientes(numeroPagina);
  }

  useEffect(() => {
    listarClientes()
      .then((lista) => {
        setClientes(lista.results);
        setTotalClientes(lista.count);
        setCargando(false);
      })
      .catch((e: unknown) => {
        setError(extraerMensajeError(e));
        setCargando(false);
      });
  }, []);

  async function seleccionarCliente(cliente: Cliente, pagina = 1) {
    setSeleccionado(cliente.id);
    setEdicion({
      nombre: cliente.nombre,
      telefono: cliente.telefono ?? "",
      correo: cliente.correo ?? "",
      genero: cliente.genero ?? "",
    });
    setConfirmandoBorrado(false);
    setError(null);
    try {
      const resultado = await listarMedidasCliente(cliente.id, pagina);
      setHistorial(resultado.results);
      setTotalMedidas(resultado.count);
      setPaginaHistorial(pagina);
    } catch (e) {
      setError(extraerMensajeError(e));
    }
  }

  async function guardarCliente(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);
    setMensaje(null);
    try {
      const creado = await crearCliente({
        nombre,
        telefono,
        correo,
        genero: genero || null,
      });
      setClientes((actuales) => [creado, ...actuales]);
      setTotalClientes((total) => total + 1);
      setNombre("");
      setTelefono("");
      setCorreo("");
      setGenero("");
      setMensaje("Cliente registrado.");
    } catch (e) {
      setError(extraerMensajeError(e));
    }
  }

  async function guardarEdicion(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!seleccionado) return;
    setError(null);
    setMensaje(null);
    setGuardando(true);
    try {
      const actualizado = await editarCliente(seleccionado, {
        ...edicion,
        genero: edicion.genero || null,
      });
      setClientes((actuales) =>
        actuales.map((item) =>
          item.id === actualizado.id ? actualizado : item,
        ),
      );
      setMensaje("Datos del cliente actualizados.");
    } catch (e) {
      setError(extraerMensajeError(e));
    } finally {
      setGuardando(false);
    }
  }

  async function confirmarEliminacion() {
    if (!seleccionado) return;
    setError(null);
    setMensaje(null);
    setGuardando(true);
    try {
      await eliminarCliente(seleccionado);
      setClientes((actuales) =>
        actuales.filter((item) => item.id !== seleccionado),
      );
      setTotalClientes((total) => Math.max(0, total - 1));
      setSeleccionado(null);
      setHistorial([]);
      setMensaje("Cliente eliminado.");
    } catch (e) {
      setError(extraerMensajeError(e));
    } finally {
      setGuardando(false);
      setConfirmandoBorrado(false);
    }
  }

  if (cargando)
    return (
      <main className="fc-page" aria-live="polite">
        Cargando clientes…
      </main>
    );

  const paginasClientes = Math.max(1, Math.ceil(totalClientes / 20));
  const paginasHistorial = Math.max(1, Math.ceil(totalMedidas / 20));
  const clienteActual = clientes.find((item) => item.id === seleccionado);

  return (
    <main className="fc-page">
      <EncabezadoPagina
        etiqueta="CLIENTES Y MEDIDAS"
        titulo="Clientes y medidas"
        descripcion="Registra, corrige o elimina clientes y búscalos por nombre, teléfono o correo. Las medidas las toma la costurera desde el pedido asignado."
      />
      {error && (
        <Aviso tono="error" role="alert">
          {error}
        </Aviso>
      )}
      {mensaje && (
        <Aviso tono="exito" icono="cheque" role="status">
          {mensaje}
        </Aviso>
      )}
      <div className="fc-grid-2">
        <section className="fc-card" aria-labelledby="titulo-buscar-clientes">
          <div className="fc-card__titulo">
            <IconoFC nombre="buscar" size={20} />
            <h2 id="titulo-buscar-clientes">Buscar clientes</h2>
            <span className="fc-card__meta">{totalClientes} clientes</span>
          </div>
          <form
            className="fc-buscador"
            onSubmit={(e) => {
              e.preventDefault();
              void cargarClientes(busqueda).catch((x: unknown) =>
                setError(extraerMensajeError(x)),
              );
            }}
          >
            <label htmlFor="buscar" className="visually-hidden">
              Nombre, teléfono o correo
            </label>
            <span className="fc-campo-icono">
              <IconoFC nombre="buscar" size={18} />
              <input
                id="buscar"
                className="form-control"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Nombre, teléfono o correo"
              />
            </span>
            <button className="btn btn-outline-primary">Buscar</button>
          </form>
          <div className="fc-tabla-card table-responsive">
            <table className="table fc-tabla mb-0">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>Teléfono</th>
                  <th>Acción</th>
                </tr>
              </thead>
              <tbody>
                {clientes.map((cliente) => (
                  <tr
                    key={cliente.id}
                    className={seleccionado === cliente.id ? "is-selected" : ""}
                  >
                    <td>
                      <strong className="d-block">{cliente.nombre}</strong>
                      <small>
                        {[cliente.genero_nombre, cliente.correo]
                          .filter(Boolean)
                          .join(" · ")}
                      </small>
                    </td>
                    <td>{cliente.telefono}</td>
                    <td>
                      <button
                        type="button"
                        className="fc-chip-accion"
                        aria-pressed={seleccionado === cliente.id}
                        title={`${cliente.nombre} · ${cliente.telefono || cliente.correo}`}
                        onClick={() => void seleccionarCliente(cliente)}
                      >
                        <IconoFC nombre="aguja" size={14} />
                        Ver ficha
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="fc-paginacion">
            <button
              className="btn btn-outline-primary"
              disabled={paginaClientes <= 1}
              onClick={() => void cargarClientes(busqueda, paginaClientes - 1)}
            >
              Anterior
            </button>
            <span>
              Página {paginaClientes} de {paginasClientes}
            </span>
            <button
              className="btn btn-outline-primary"
              disabled={paginaClientes >= Math.ceil(totalClientes / 20)}
              onClick={() => void cargarClientes(busqueda, paginaClientes + 1)}
            >
              Siguiente
            </button>
          </div>
        </section>
        <section
          className="fc-card fc-card--lateral"
          id="registrar-cliente"
          aria-labelledby="titulo-registrar-cliente"
        >
          <div className="fc-card__titulo">
            <IconoFC nombre="equipo" size={20} />
            <h2 id="titulo-registrar-cliente">Registrar cliente</h2>
          </div>
          <p className="fc-ayuda">
            Solo pedimos los datos necesarios. El teléfono y el correo no se
            pueden repetir.
          </p>
          <form onSubmit={(e) => void guardarCliente(e)} className="fc-form">
            <div>
              <label className="form-label" htmlFor="nombre">
                Nombre
              </label>
              <input
                id="nombre"
                className="form-control"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                required
                maxLength={200}
              />
            </div>
            <div>
              <label className="form-label" htmlFor="telefono">
                Teléfono
              </label>
              <input
                id="telefono"
                className="form-control"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
              />
            </div>
            <div>
              <label className="form-label" htmlFor="correo">
                Correo
              </label>
              <input
                id="correo"
                type="email"
                className="form-control"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
              />
            </div>
            <div>
              <label className="form-label" htmlFor="genero">
                Género
              </label>
              <select
                id="genero"
                className="form-select"
                value={genero}
                onChange={(e) =>
                  setGenero(e.target.value as GeneroCliente | "")
                }
              >
                <option value="">Sin indicar</option>
                {GENEROS_CLIENTE.map((opcion) => (
                  <option key={opcion.valor} value={opcion.valor}>
                    {opcion.nombre}
                  </option>
                ))}
              </select>
            </div>
            <button className="btn btn-primary w-100">Guardar cliente</button>
          </form>
        </section>
      </div>
      {seleccionado && (
        <div className="fc-grid-2" id="ficha-cliente">
          <section className="fc-card" aria-labelledby="titulo-datos-cliente">
            <div className="fc-card__titulo">
              <IconoFC nombre="equipo" size={20} />
              <h2 id="titulo-datos-cliente">Datos del cliente</h2>
              {clienteActual && (
                <span className="fc-card__meta">{clienteActual.nombre}</span>
              )}
            </div>
            <form onSubmit={(e) => void guardarEdicion(e)} className="fc-form">
              <div>
                <label className="form-label" htmlFor="editar-nombre">
                  Nombre
                </label>
                <input
                  id="editar-nombre"
                  className="form-control"
                  value={edicion.nombre}
                  onChange={(e) =>
                    setEdicion((actual) => ({
                      ...actual,
                      nombre: e.target.value,
                    }))
                  }
                  required
                  maxLength={200}
                />
              </div>
              <div className="fc-form__fila">
                <div>
                  <label className="form-label" htmlFor="editar-telefono">
                    Teléfono
                  </label>
                  <input
                    id="editar-telefono"
                    className="form-control"
                    value={edicion.telefono}
                    onChange={(e) =>
                      setEdicion((actual) => ({
                        ...actual,
                        telefono: e.target.value,
                      }))
                    }
                  />
                </div>
                <div>
                  <label className="form-label" htmlFor="editar-correo">
                    Correo
                  </label>
                  <input
                    id="editar-correo"
                    type="email"
                    className="form-control"
                    value={edicion.correo}
                    onChange={(e) =>
                      setEdicion((actual) => ({
                        ...actual,
                        correo: e.target.value,
                      }))
                    }
                  />
                </div>
              </div>
              <div>
                <label className="form-label" htmlFor="editar-genero">
                  Género
                </label>
                <select
                  id="editar-genero"
                  className="form-select"
                  value={edicion.genero}
                  onChange={(e) =>
                    setEdicion((actual) => ({
                      ...actual,
                      genero: e.target.value as GeneroCliente | "",
                    }))
                  }
                >
                  <option value="">Sin indicar</option>
                  {GENEROS_CLIENTE.map((opcion) => (
                    <option key={opcion.valor} value={opcion.valor}>
                      {opcion.nombre}
                    </option>
                  ))}
                </select>
              </div>
              <div className="fc-form__acciones">
                <button className="btn btn-primary" disabled={guardando}>
                  Guardar cambios
                </button>
                {!confirmandoBorrado ? (
                  <button
                    type="button"
                    className="btn btn-outline-danger"
                    disabled={guardando}
                    onClick={() => setConfirmandoBorrado(true)}
                  >
                    Eliminar cliente
                  </button>
                ) : null}
              </div>
            </form>
            {confirmandoBorrado && (
              <Aviso tono="error" role="alert">
                <p className="mb-2">
                  ¿Eliminar a {clienteActual?.nombre} y sus tomas de medidas? No
                  se puede deshacer. Si tiene pedidos, el sistema no lo
                  permitirá.
                </p>
                <div className="fc-form__acciones">
                  <button
                    type="button"
                    className="btn btn-danger"
                    disabled={guardando}
                    onClick={() => void confirmarEliminacion()}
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
            <AccesoPortalCliente clienteId={seleccionado} />
          </section>
          <section
            className="fc-card fc-card--lateral"
            aria-labelledby="titulo-historial-medidas"
          >
            <div className="fc-card__titulo">
              <IconoFC nombre="reloj" size={20} />
              <h2 id="titulo-historial-medidas">Historial de medidas</h2>
              <span className="fc-card__meta">{totalMedidas} tomas</span>
            </div>
            <p className="fc-ayuda">
              Solo la costurera toma medidas, desde el pedido que tiene
              asignado. Cada toma se guarda como un registro nuevo.
            </p>
            {historial.length === 0 ? (
              <p>No hay tomas registradas.</p>
            ) : (
              <>
                {historial.map((toma, indice) => (
                  <article
                    className={`fc-toma${indice === 0 ? " fc-toma--reciente" : ""}`}
                    key={toma.id}
                  >
                    <div className="fc-toma__cabecera">
                      <strong>
                        {toma.categoria} · {toma.prenda ?? "Bebé"}
                      </strong>
                      <span>
                        {new Date(toma.fecha).toLocaleDateString("es-EC")} ·{" "}
                        {toma.tomada_por}
                      </span>
                    </div>
                    <ul>
                      {Object.entries(toma.valores_cm).map(
                        ([codigo, valor]) => (
                          <li key={codigo}>
                            {codigo}: {valor} cm
                          </li>
                        ),
                      )}
                    </ul>
                  </article>
                ))}
                <div className="fc-paginacion">
                  <button
                    className="btn btn-outline-primary"
                    disabled={paginaHistorial <= 1}
                    onClick={() =>
                      clienteActual &&
                      void seleccionarCliente(
                        clienteActual,
                        paginaHistorial - 1,
                      )
                    }
                  >
                    Anterior
                  </button>
                  <span>
                    Página {paginaHistorial} de {paginasHistorial}
                  </span>
                  <button
                    className="btn btn-outline-primary"
                    disabled={paginaHistorial >= Math.ceil(totalMedidas / 20)}
                    onClick={() =>
                      clienteActual &&
                      void seleccionarCliente(
                        clienteActual,
                        paginaHistorial + 1,
                      )
                    }
                  >
                    Siguiente
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
