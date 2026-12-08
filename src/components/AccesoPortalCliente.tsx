import { useEffect, useState } from "react";
import { extraerMensajeError } from "../api/errores";
import {
  darAccesoPortal,
  obtenerAccesoPortal,
  quitarAccesoPortal,
  type AccesoPortal,
} from "../api/portal";
import Aviso from "./Aviso";

/* Ficha del cliente (recepción y administradora): dar acceso al portal del
 * cliente, reenviar la invitación por correo o quitar el acceso. La API
 * decide si se puede (correo obligatorio, correo no usado por otra cuenta). */
export default function AccesoPortalCliente({
  clienteId,
}: {
  clienteId: number;
}) {
  const [acceso, setAcceso] = useState<AccesoPortal | null>(null);
  const [trabajando, setTrabajando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setAcceso(null);
    setMensaje(null);
    setError(null);
    obtenerAccesoPortal(clienteId)
      .then(setAcceso)
      .catch((e) => setError(extraerMensajeError(e)));
  }, [clienteId]);

  async function ejecutar(accion: () => Promise<AccesoPortal>, ok: string) {
    setTrabajando(true);
    setError(null);
    setMensaje(null);
    try {
      const nuevo = await accion();
      setAcceso(nuevo);
      setMensaje(
        nuevo.correo_enviado === false
          ? "El acceso quedó listo, pero el correo no se pudo enviar. Inténtalo más tarde."
          : ok,
      );
    } catch (e) {
      setError(extraerMensajeError(e));
    } finally {
      setTrabajando(false);
    }
  }

  return (
    <div className="fc-portal__acceso-cliente" aria-live="polite">
      <h3 className="h6 mb-1">Portal del cliente</h3>
      {acceso && (
        <p className="small mb-2">
          {acceso.tiene_acceso
            ? acceso.contrasena_creada
              ? `Tiene acceso con ${acceso.correo}.`
              : `Invitación enviada a ${acceso.correo}; aún no crea su contraseña.`
            : "Sin acceso al portal."}
        </p>
      )}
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
          <button
            type="button"
            className="btn btn-outline-primary btn-sm"
            disabled={trabajando}
            onClick={() =>
              void ejecutar(
                () => darAccesoPortal(clienteId),
                "Enviamos al cliente el enlace para crear su contraseña.",
              )
            }
          >
            {acceso.tiene_acceso
              ? "Reenviar invitación"
              : "Dar acceso al portal"}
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
    </div>
  );
}
