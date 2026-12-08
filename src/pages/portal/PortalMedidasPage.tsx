import { useEffect, useState } from "react";
import { extraerMensajeError } from "../../api/errores";
import { listarMisMedidas, type TomaMedidaPortal } from "../../api/portal";
import Aviso from "../../components/Aviso";
import EncabezadoPagina from "../../components/EncabezadoPagina";
import { fecha } from "./formato";

/* Solo lectura: las medidas las toma la costurera en el taller. */
export default function PortalMedidasPage() {
  const [tomas, setTomas] = useState<TomaMedidaPortal[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listarMisMedidas()
      .then(setTomas)
      .catch((e) => setError(extraerMensajeError(e)));
  }, []);

  return (
    <section aria-labelledby="portal-medidas">
      <EncabezadoPagina
        id="portal-medidas"
        etiqueta="MI PORTAL"
        titulo="Mis medidas"
        descripcion="Medidas tomadas en el taller, en centímetros. Si algo cambió, avísanos en recepción."
      />
      {error && (
        <Aviso tono="error" role="alert">
          {error}
        </Aviso>
      )}
      {tomas === null && !error && <p aria-live="polite">Cargando…</p>}
      {tomas?.length === 0 && (
        <Aviso tono="neutro">Aún no tenemos medidas registradas.</Aviso>
      )}
      <div className="fc-portal__grid">
        {tomas?.map((toma) => (
          <section key={toma.id} className="fc-card">
            <h2 className="h6 fc-portal__titulo-seccion">
              {toma.prenda ?? "Medidas generales"} · {toma.categoria}
            </h2>
            <p className="small">Tomadas el {fecha(toma.fecha)}</p>
            <table className="table table-sm mb-0">
              <tbody>
                {toma.valores.map((valor) => (
                  <tr key={valor.codigo}>
                    <th scope="row" className="fw-normal">
                      {valor.nombre}
                    </th>
                    <td className="text-end">{valor.valor_cm} cm</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ))}
      </div>
    </section>
  );
}
