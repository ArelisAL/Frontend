import { useEffect, useState, type FormEvent } from "react";
import { extraerMensajeError } from "../api/errores";
import {
  darAccesoPortal,
  obtenerAccesoPortal,
  quitarAccesoPortal,
  type AccesoPortal,
} from "../api/portal";
import Aviso from "./Aviso";

/* Ficha del cliente (recepción y administradora): dar acceso al portal sin
 * enviar correos. El cliente entra con Google usando el correo de su ficha.
 * Opcionalmente, recepción define una contraseña temporal (como la
 * administradora con el personal), se la entrega en persona y el cliente la
 * cambia en su primer ingreso. La API decide si se puede (correo obligatorio,
 * correo no usado por otra cuenta, contraseña de al menos 10 caracteres). */
export default function AccesoPortalCliente({
  clienteId,
}: {
  clienteId: number;
}) {
  const [acceso, setAcceso] = useState<AccesoPortal | null>(null);
  const [trabajando, setTrabajando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [formTemporal, setFormTemporal] = useState(false);
  const [temporal, setTemporal] = useState("");
  const [mostrarTemporal, setMostrarTemporal] = useState(false);

  useEffect(() => {
    setAcceso(null);
    setMensaje(null);
    setError(null);
    setFormTemporal(false);
    setTemporal("");
    obtenerAccesoPortal(clienteId)
      .then(setAcceso)
      .catch((e) => setError(extraerMensajeError(e)));
  }, [clienteId]);

  async function ejecutar(
    accion: () => Promise<AccesoPortal>,
    ok: string,
  ): Promise<boolean> {
    setTrabajando(true);
    setError(null);
    setMensaje(null);
    try {
      setAcceso(await accion());
      setMensaje(ok);
      return true;
    } catch (e) {
      setError(extraerMensajeError(e));
      return false;
    } finally {
      setTrabajando(false);
    }
  }

  async function guardarTemporal(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const listo = await ejecutar(
      () => darAccesoPortal(clienteId, temporal),
      "Contraseña temporal asignada. Entrégala en persona; el cliente deberá cambiarla al ingresar y sus sesiones abiertas se cerraron.",
    );
    if (listo) {
      setFormTemporal(false);
      setTemporal("");
      setMostrarTemporal(false);
    }
  }

  function estado(a: AccesoPortal) {
    if (!a.tiene_acceso) return "Sin acceso al portal.";
    if (a.debe_cambiar_contrasena)
      return `Tiene acceso con ${a.correo}. Debe cambiar su contraseña temporal al ingresar.`;
    if (a.tiene_contrasena)
      return `Tiene acceso con ${a.correo} (Google o su contraseña).`;
    return `Tiene acceso con ${a.correo}: entra con «Iniciar sesión con Google».`;
  }

  return (
    <div className="fc-portal__acceso-cliente" aria-live="polite">
      <h3 className="h6 mb-1">Portal del cliente</h3>
      {acceso && <p className="small mb-2">{estado(acceso)}</p>}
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
      {acceso && (
        <div className="fc-form__acciones">
          {!acceso.tiene_acceso && (
            <button
              type="button"
              className="btn btn-outline-primary btn-sm"
              disabled={trabajando}
              onClick={() =>
                void ejecutar(
                  () => darAccesoPortal(clienteId),
                  "Acceso listo. El cliente entra con Google usando el correo de su ficha, o asígnale una contraseña temporal.",
                )
              }
            >
              Dar acceso al portal
            </button>
          )}
          <button
            type="button"
            className="btn btn-outline-primary btn-sm"
            disabled={trabajando}
            aria-expanded={formTemporal}
            onClick={() => setFormTemporal((v) => !v)}
          >
            {acceso.tiene_acceso
              ? "Restablecer contraseña temporal"
              : "Dar acceso con contraseña temporal"}
          </button>
          {acceso.tiene_acceso && (
            <button
              type="button"
              className="btn btn-outline-danger btn-sm"
              disabled={trabajando}
              onClick={() =>
                void ejecutar(
                  () => quitarAccesoPortal(clienteId),
                  "Se quitó el acceso al portal.",
                )
              }
            >
              Quitar acceso
            </button>
          )}
        </div>
      )}
      {acceso && formTemporal && (
        <form className="mt-2" onSubmit={guardarTemporal}>
          <label className="form-label small" htmlFor="portal-temporal">
            Contraseña temporal (mínimo 10 caracteres)
          </label>
          <div className="input-group input-group-sm mb-2">
            <input
              id="portal-temporal"
              className="form-control"
              type={mostrarTemporal ? "text" : "password"}
              autoComplete="new-password"
              minLength={10}
              required
              value={temporal}
              onChange={(e) => setTemporal(e.target.value)}
            />
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={() => setMostrarTemporal((v) => !v)}
              aria-label={
                mostrarTemporal
                  ? "Ocultar contraseña temporal"
                  : "Mostrar contraseña temporal"
              }
            >
              {mostrarTemporal ? "Ocultar" : "Mostrar"}
            </button>
          </div>
          <button
            type="submit"
            className="btn fc-btn-morado btn-sm"
            disabled={trabajando}
          >
            Guardar contraseña temporal
          </button>
        </form>
      )}
    </div>
  );
}
