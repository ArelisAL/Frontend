import { useEffect, useState } from "react";
import { extraerMensajeError } from "../api/errores";
import {
  listarFotosPedido,
  obtenerFotoPedido,
  type FotoPedido,
} from "../api/pedidos";
import IconoFC from "./IconoFC";

const ETIQUETA_ESTADO: Record<string, string> = {
  EN_PROCESO: "En proceso",
  TERMINADO: "Terminado",
};

/**
 * Fotos del trabajo que tomó la costurera desde la app (01/12/2026).
 * Solo consulta: las fotos se piden una por una a la API (no son públicas).
 */
export default function FotosPedido({ codigo }: { codigo: string }) {
  const [fotos, setFotos] = useState<FotoPedido[]>([]);
  const [imagenes, setImagenes] = useState<Record<number, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let vigente = true;
    setFotos([]);
    setImagenes({});
    setError(null);
    setCargando(true);
    listarFotosPedido(codigo)
      .then(async (lista) => {
        if (!vigente) return;
        setFotos(lista);
        setCargando(false);
        for (const foto of lista) {
          const imagen = await obtenerFotoPedido(codigo, foto.id);
          if (!vigente) return;
          setImagenes((actuales) => ({ ...actuales, [foto.id]: imagen }));
        }
      })
      .catch((e: unknown) => {
        if (!vigente) return;
        setError(extraerMensajeError(e));
        setCargando(false);
      });
    return () => {
      vigente = false;
    };
  }, [codigo]);

  return (
    <section className="fc-card" aria-label="Fotos del trabajo">
      <div className="fc-card__titulo">
        <IconoFC nombre="prenda" size={20} />
        <h3>Fotos del trabajo</h3>
        <span className="fc-card__meta">{fotos.length}</span>
      </div>
      {error ? (
        <p className="fc-ayuda" role="alert">
          {error}
        </p>
      ) : cargando ? (
        <p className="fc-ayuda">Cargando fotos…</p>
      ) : fotos.length === 0 ? (
        <p className="fc-ayuda">
          La costurera todavía no agregó fotos. Las toma desde la app al avanzar
          el pedido a «Terminado».
        </p>
      ) : (
        <ul className="fc-fotos-pedido">
          {fotos.map((foto) => (
            <li key={foto.id}>
              {imagenes[foto.id] ? (
                <img
                  src={imagenes[foto.id]}
                  alt={`Foto del pedido ${codigo} tomada por ${foto.subida_por_nombre}`}
                />
              ) : (
                <span className="fc-fotos-pedido__vacia">Cargando…</span>
              )}
              <small>
                {ETIQUETA_ESTADO[foto.estado_pedido] ?? foto.estado_pedido} ·{" "}
                {new Date(foto.creada_en).toLocaleDateString("es-EC")} ·{" "}
                {foto.subida_por_nombre}
              </small>
              {foto.nota && <small>{foto.nota}</small>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
