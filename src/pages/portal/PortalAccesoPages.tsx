import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { extraerMensajeError } from "../../api/errores";
import { restablecerContrasena, solicitarRecuperacion } from "../../api/portal";
import logo from "../../assets/logo-fran-costuras.png";
import Aviso from "../../components/Aviso";

function TarjetaAcceso({
  titulo,
  children,
}: {
  titulo: string;
  children: ReactNode;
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
          <Link to="/portal/ingresar">Volver a iniciar sesión</Link>
        </p>
      </section>
    </main>
  );
}

export function PortalRecuperarPage() {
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
      {enviado ? (
        <Aviso tono="exito" icono="cheque" role="status">
          Si el correo pertenece a una cuenta del portal, te enviamos un enlace
          para crear una contraseña nueva. Revisa tu bandeja de entrada.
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
