import { GoogleLogin } from "@react-oauth/google";
import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  cerrarSesion,
  esSolicitudEnviada,
  loginConGoogle,
  obtenerUsuarioActual,
  registrarCliente,
  type Usuario,
} from "../../api/auth";
import { extraerMensajeError } from "../../api/errores";
import {
  recuperarConGoogle,
  restablecerContrasena,
  solicitarRecuperacion,
} from "../../api/portal";
import logo from "../../assets/logo-fran-costuras.png";
import Aviso from "../../components/Aviso";

function TarjetaAcceso({
  titulo,
  children,
  pie,
}: {
  titulo: string;
  children: ReactNode;
  pie?: string;
}) {
  return (
    <main className="fc-portal__acceso">
      <section
        className="fc-portal__acceso-tarjeta"
        aria-labelledby="titulo-acceso"
      >
        <img src={logo} alt="Fran-Costuras — Diseña, Cose, Crea" />
        <h1 id="titulo-acceso" className="h4">
          {titulo}
        </h1>
        {children}
        <p className="mt-3 mb-0">
          {pie ? (
            <>
              {pie} <Link to="/portal/ingresar">Iniciar sesión</Link>
            </>
          ) : (
            <Link to="/portal/ingresar">Volver a iniciar sesión</Link>
          )}
        </p>
      </section>
    </main>
  );
}

/* Recuperar con Google: el cliente demuestra con Google que el correo de su
 * ficha es suyo y crea una contraseña nueva. No depende del envío de correos. */
function RecuperarConGoogle() {
  const [credencial, setCredencial] = useState<string | null>(null);
  const [clave, setClave] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [listo, setListo] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!credencial) return;
    if (clave !== confirmacion) {
      setError("Las dos contraseñas no coinciden.");
      return;
    }
    setCargando(true);
    setError(null);
    try {
      await recuperarConGoogle(credencial, clave);
      setListo(true);
    } catch (e) {
      setError(extraerMensajeError(e));
      // La credencial de Google es de un solo uso corto: se pide de nuevo.
      setCredencial(null);
    } finally {
      setCargando(false);
    }
  }

  if (listo)
    return (
      <Aviso tono="exito" icono="cheque" role="status">
        ¡Listo! Ya puedes iniciar sesión con tu nueva contraseña o con Google.
      </Aviso>
    );

  return (
    <section aria-labelledby="titulo-recuperar-google" className="mb-4">
      <h2 id="titulo-recuperar-google" className="h6">
        Con tu cuenta de Google
      </h2>
      {error && (
        <Aviso tono="error" role="alert">
          {error}
        </Aviso>
      )}
      {credencial ? (
        <form onSubmit={enviar}>
          <label htmlFor="clave-google" className="form-label">
            Contraseña nueva (mínimo 10 caracteres)
          </label>
          <input
            id="clave-google"
            type="password"
            className="form-control mb-3"
            required
            minLength={10}
            autoComplete="new-password"
            value={clave}
            onChange={(e) => setClave(e.target.value)}
          />
          <label htmlFor="clave-google-confirmar" className="form-label">
            Repite la contraseña
          </label>
          <input
            id="clave-google-confirmar"
            type="password"
            className="form-control mb-3"
            required
            minLength={10}
            autoComplete="new-password"
            value={confirmacion}
            onChange={(e) => setConfirmacion(e.target.value)}
          />
          <button
            type="submit"
            className="btn fc-btn-morado w-100"
            disabled={cargando}
          >
            {cargando ? "Guardando…" : "Guardar contraseña"}
          </button>
        </form>
      ) : (
        <>
          <p className="small mb-2">
            Elige la cuenta de Google con el mismo correo que diste en el taller
            y crea una contraseña nueva.
          </p>
          <GoogleLogin
            onSuccess={({ credential }) => {
              if (credential) {
                setError(null);
                setCredencial(credential);
              } else {
                setError("Google no devolvió una credencial válida.");
              }
            }}
            onError={() =>
              setError("No se pudo verificar con Google. Inténtalo de nuevo.")
            }
            text="continue_with"
            shape="pill"
          />
        </>
      )}
    </section>
  );
}

export function PortalRecuperarPage() {
  const conGoogle = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);
  const [email, setEmail] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setCargando(true);
    setError(null);
    try {
      await solicitarRecuperacion(email);
      setEnviado(true);
    } catch (e) {
      setError(extraerMensajeError(e));
    } finally {
      setCargando(false);
    }
  }

  return (
    <TarjetaAcceso titulo="Recuperar contraseña">
      <p className="small mb-3">
        Solo para clientes del portal. Si trabajas en el taller, pide a la
        administradora que restablezca tu contraseña.
      </p>
      {conGoogle && <RecuperarConGoogle />}
      {conGoogle && (
        <h2 className="h6" id="titulo-recuperar-correo">
          Con un enlace a tu correo
        </h2>
      )}
      {enviado ? (
        <Aviso tono="exito" icono="cheque" role="status">
          Si el correo pertenece a una cuenta de cliente del portal, te enviamos
          un enlace para crear una contraseña nueva. Revisa tu bandeja de
          entrada.
        </Aviso>
      ) : (
        <form onSubmit={enviar}>
          <label htmlFor="correo-recuperar" className="form-label">
            Correo electrónico
          </label>
          <input
            id="correo-recuperar"
            type="email"
            className="form-control mb-3"
            required
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {error && (
            <Aviso tono="error" role="alert">
              {error}
            </Aviso>
          )}
          <button
            type="submit"
            className="btn fc-btn-morado w-100"
            disabled={cargando}
          >
            {cargando ? "Enviando…" : "Enviar enlace"}
          </button>
        </form>
      )}
    </TarjetaAcceso>
  );
}

export function PortalRestablecerPage() {
  const [parametros] = useSearchParams();
  const uid = parametros.get("uid") ?? "";
  const token = parametros.get("token") ?? "";
  const [clave, setClave] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [listo, setListo] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (clave !== confirmacion) {
      setError("Las dos contraseñas no coinciden.");
      return;
    }
    setCargando(true);
    setError(null);
    try {
      await restablecerContrasena(uid, token, clave);
      setListo(true);
    } catch (e) {
      setError(extraerMensajeError(e));
    } finally {
      setCargando(false);
    }
  }

  if (!uid || !token)
    return (
      <TarjetaAcceso titulo="Crear contraseña">
        <Aviso tono="error" role="alert">
          El enlace no está completo. Abre de nuevo el enlace del correo o pide
          uno nuevo.
        </Aviso>
        <Link to="/portal/recuperar">Pedir un enlace nuevo</Link>
      </TarjetaAcceso>
    );

  return (
    <TarjetaAcceso titulo="Crear contraseña">
      {listo ? (
        <Aviso tono="exito" icono="cheque" role="status">
          ¡Listo! Ya puedes iniciar sesión con tu nueva contraseña.
        </Aviso>
      ) : (
        <form onSubmit={enviar}>
          <label htmlFor="clave-nueva" className="form-label">
            Contraseña nueva (mínimo 10 caracteres)
          </label>
          <input
            id="clave-nueva"
            type="password"
            className="form-control mb-3"
            required
            minLength={10}
            autoComplete="new-password"
            value={clave}
            onChange={(e) => setClave(e.target.value)}
          />
          <label htmlFor="clave-confirmar" className="form-label">
            Repite la contraseña
          </label>
          <input
            id="clave-confirmar"
            type="password"
            className="form-control mb-3"
            required
            minLength={10}
            autoComplete="new-password"
            value={confirmacion}
            onChange={(e) => setConfirmacion(e.target.value)}
          />
          {error && (
            <Aviso tono="error" role="alert">
              {error}
            </Aviso>
          )}
          <button
            type="submit"
            className="btn fc-btn-morado w-100"
            disabled={cargando}
          >
            {cargando ? "Guardando…" : "Guardar contraseña"}
          </button>
        </form>
      )}
    </TarjetaAcceso>
  );
}

/* «Crear cuenta» del portal (pedido de Arelis, 08/12/2026): el cliente crea su
 * propia cuenta con correo y contraseña, o con Google (solo clientes). Si el
 * taller ya registró su correo en una ficha, la API pide entrar con Google
 * (correo verificado) para ligarla sin exponer datos de otra persona. */
export function PortalCrearCuentaPage({
  onAutenticado,
}: {
  onAutenticado: (usuario: Usuario) => void;
}) {
  const navigate = useNavigate();
  const conGoogle = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [clave, setClave] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviada, setEnviada] = useState<string | null>(null);

  async function entrar(
    crear: () => Promise<Awaited<ReturnType<typeof loginConGoogle>>>,
  ) {
    setCargando(true);
    setError(null);
    try {
      const respuesta = await crear();
      // Cuenta nueva: recepción debe aprobarla antes de entrar (08/12/2026).
      if (esSolicitudEnviada(respuesta)) {
        setEnviada(respuesta.detalle);
        return;
      }
      const usuario = await obtenerUsuarioActual();
      if (usuario.rol !== "cliente") {
        await cerrarSesion();
        throw new Error(
          "El acceso con Google es solo para clientes. El personal del taller entra con su correo y contraseña.",
        );
      }
      onAutenticado(usuario);
      navigate("/portal", { replace: true });
    } catch (e) {
      setError(extraerMensajeError(e));
    } finally {
      setCargando(false);
    }
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (clave !== confirmacion) {
      setError("Las dos contraseñas no coinciden.");
      return;
    }
    void entrar(() =>
      registrarCliente({ nombre: nombre.trim(), email, password: clave }),
    );
  }

  if (enviada)
    return (
      <TarjetaAcceso titulo="Tu cuenta está en revisión">
        <Aviso tono="exito" icono="cheque" role="status">
          {enviada}
        </Aviso>
        <p className="small mb-0">
          Mientras tanto, si ya eres cliente del taller, recepción puede
          ayudarte a confirmar tus datos.
        </p>
      </TarjetaAcceso>
    );

  return (
    <TarjetaAcceso titulo="Crear mi cuenta" pie="¿Ya tienes cuenta?">
      <p className="text-muted small">
        Sigue tus pedidos, revisa tus medidas y pide cotizaciones desde tu
        espacio de cliente. Recepción revisa cada cuenta nueva antes de
        activarla.
      </p>
      {conGoogle && (
        <>
          <div className="auth-google mb-3">
            <GoogleLogin
              onSuccess={({ credential }) =>
                credential
                  ? void entrar(() => loginConGoogle(credential))
                  : setError("Google no devolvió una credencial válida.")
              }
              onError={() =>
                setError("No se pudo continuar con Google. Inténtalo de nuevo.")
              }
              text="signup_with"
              shape="pill"
            />
          </div>
          <div className="auth-divider">
            <span>o con tu correo</span>
          </div>
        </>
      )}
      <form onSubmit={enviar}>
        <label htmlFor="registro-nombre" className="form-label">
          Nombre completo
        </label>
        <input
          id="registro-nombre"
          className="form-control mb-3"
          required
          maxLength={100}
          autoComplete="name"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          disabled={cargando}
        />
        <label htmlFor="registro-correo" className="form-label">
          Correo electrónico
        </label>
        <input
          id="registro-correo"
          type="email"
          className="form-control mb-3"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={cargando}
        />
        <label htmlFor="registro-clave" className="form-label">
          Contraseña (mínimo 10 caracteres)
        </label>
        <input
          id="registro-clave"
          type="password"
          className="form-control mb-3"
          required
          minLength={10}
          autoComplete="new-password"
          value={clave}
          onChange={(e) => setClave(e.target.value)}
          disabled={cargando}
        />
        <label htmlFor="registro-confirmar" className="form-label">
          Repite la contraseña
        </label>
        <input
          id="registro-confirmar"
          type="password"
          className="form-control mb-3"
          required
          minLength={10}
          autoComplete="new-password"
          value={confirmacion}
          onChange={(e) => setConfirmacion(e.target.value)}
          disabled={cargando}
        />
        {error && (
          <Aviso tono="error" role="alert">
            {error}
          </Aviso>
        )}
        <button
          type="submit"
          className="btn fc-btn-morado w-100"
          disabled={cargando}
        >
          {cargando ? "Creando tu cuenta…" : "Crear cuenta"}
        </button>
      </form>
    </TarjetaAcceso>
  );
}
