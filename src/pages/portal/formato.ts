/* Solo formato de pantalla: los importes ya vienen calculados por la API. */
export function dinero(valor: string | number | null | undefined): string {
  if (valor === null || valor === undefined || valor === "") return "—";
  const numero = Number(valor);
  return Number.isFinite(numero) ? `$${numero.toFixed(2)}` : String(valor);
}

export function fecha(valor: string | null | undefined): string {
  if (!valor) return "—";
  const texto = valor.length === 10 ? `${valor}T12:00:00` : valor;
  const dia = new Date(texto);
  return Number.isNaN(dia.getTime())
    ? valor
    : dia.toLocaleDateString("es-EC", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
}

export const NOMBRE_ESTADO: Record<string, string> = {
  PENDIENTE: "Pendiente",
  EN_PROCESO: "En proceso",
  TERMINADO: "Listo para retirar",
  ENTREGADO: "Entregado",
};
