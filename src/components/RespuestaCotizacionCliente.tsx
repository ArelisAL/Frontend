import { useEffect, useState } from "react";
import {
  obtenerRespuestaCotizacion,
  type RespuestaCotizacion,
} from "../api/portal";
import Aviso from "./Aviso";

/* Detalle del pedido (recepción y administradora): lo que el cliente
 * respondió a la cotización desde su portal. Solo se muestra si respondió. */
export default function RespuestaCotizacionCliente({
  codigo,
  totalCerrado,
}: {
  codigo: string;
  totalCerrado: boolean;
}) {
  const [respuesta, setRespuesta] = useState<RespuestaCotizacion | null>(null);

  useEffect(() => {
    setRespuesta(null);
    if (!totalCerrado) return;
    let vigente = true;
    obtenerRespuestaCotizacion(codigo)
      .then((datos) => vigente && setRespuesta(datos))
      .catch(() => undefined);
    return () => {
      vigente = false;
    };
  }, [codigo, totalCerrado]);

  if (!respuesta) return null;
  const acepto = respuesta.decision === "ACEPTADA";
  return (
    <Aviso
      tono={acepto ? "exito" : "error"}
      icono={acepto ? "cheque" : "alerta"}
    >
      <strong>El cliente {acepto ? "aceptó" : "rechazó"} la cotización</strong>{" "}
      desde su portal el{" "}
      {new Date(respuesta.respondida_en).toLocaleDateString("es-EC")} (total $
      {Number(respuesta.total_respondido).toFixed(2)}).
      {respuesta.comentario && ` Comentario: «${respuesta.comentario}».`}
    </Aviso>
  );
}
