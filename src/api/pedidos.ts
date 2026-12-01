import { api } from "./http";
import type { Pagina, Prenda } from "./clientes";

export interface Pedido {
  id: number;
  codigo: string;
  cliente: number;
  cliente_nombre: string;
  cliente_genero?: string | null;
  prenda: number;
  prenda_nombre: string;
  categoria_codigo: string;
  categoria_nombre?: string;
  descripcion: string;
  fecha_entrega: string;
  estado: string;
  costurera: number | null;
  costurera_nombre: string | null;
  nota_interna: string;
  total: string;
  total_cerrado_en?: string | null;
  creado_en: string;
  entregado_en: string | null;
  medidas_ultima_toma: {
    valores_cm: Record<string, number>;
    fecha: string;
    categoria: string;
  } | null;
}

export async function listarPrendasPedidos(
  categoria?: string,
): Promise<Pagina<Prenda>> {
  const { data } = await api.get<Pagina<Prenda>>("/catalogo/prendas/", {
    params: categoria ? { categoria } : undefined,
  });
  return data;
}

export async function listarPedidos(
  q = "",
  page = 1,
  estado?: string,
  propios = false,
): Promise<Pagina<Pedido>> {
  const { data } = await api.get<Pagina<Pedido>>(
    propios ? "/mis-pedidos/" : "/pedidos/",
    {
      params: {
        ...(q ? { q } : {}),
        page,
        ...(estado
          ? {
              estado,
              ...(estado === "ENTREGADO" ? { incluir_entregados: true } : {}),
            }
          : {}),
      },
    },
  );
  return data;
}

export async function listarPedidosParaPagos(
  q = "",
  page = 1,
): Promise<Pagina<Pedido>> {
  const { data } = await api.get<Pagina<Pedido>>("/pedidos/", {
    params: {
      ...(q ? { q } : {}),
      page,
      incluir_entregados: true,
    },
  });
  return data;
}

export async function crearPedido(datos: {
  cliente: number;
  prenda: number;
  fecha_entrega: string;
  descripcion: string;
}): Promise<Pedido> {
  const { data } = await api.post<Pedido>("/pedidos/", datos);
  return data;
}

export async function obtenerPedido(codigo: string): Promise<Pedido> {
  const { data } = await api.get<Pedido>(`/pedidos/${codigo}/`);
  return data;
}

export async function guardarNotaInterna(
  codigo: string,
  nota_interna: string,
): Promise<Pedido> {
  const { data } = await api.patch<Pedido>(`/pedidos/${codigo}/notas/`, {
    nota_interna,
  });
  return data;
}

export interface HistorialEstado {
  id: number;
  estado_anterior: string;
  estado_nuevo: string;
  fecha_hora: string;
  usuario_nombre: string;
}

export interface OpcionTelaConsumo {
  id: number;
  nombre: string;
  color: string;
  metros_disponibles: string;
  colores_disponibles: string[];
  tiene_imagen: boolean;
  imagen_actualizada_en: string | null;
}

/** GET /telas/{id}/imagen/ — foto de la tela como data URL (administradora y recepción). */
export async function obtenerImagenTela(id: number): Promise<string> {
  const { data } = await api.get<{ imagen: string }>(`/telas/${id}/imagen/`);
  return data.imagen;
}

export interface UsoTelaPedido {
  id: number;
  tela: number;
  tela_nombre: string;
  tela_color: string;
  metros_usados: string;
  registrado_por_nombre: string | null;
  confirmado: boolean;
  vigente: boolean;
  reemplazado_en: string | null;
  reemplazado_por_nombre: string | null;
  fecha: string;
}

export async function listarOpcionesTelaConsumo(): Promise<
  Pagina<OpcionTelaConsumo>
> {
  const { data } = await api.get<Pagina<OpcionTelaConsumo>>(
    "/telas/opciones-consumo/",
  );
  return data;
}

export async function listarConsumosPedido(
  codigo: string,
): Promise<Pagina<UsoTelaPedido>> {
  const { data } = await api.get<Pagina<UsoTelaPedido>>(
    `/pedidos/${codigo}/consumos/`,
  );
  return data;
}

export async function registrarConsumosPedido(
  codigo: string,
  usos: { tela: number; metros_usados: string }[],
): Promise<UsoTelaPedido[]> {
  const { data } = await api.post<UsoTelaPedido[]>(
    `/pedidos/${codigo}/consumos/`,
    { usos },
  );
  return data;
}

export async function cambiarEstadoPedido(
  codigo: string,
): Promise<HistorialEstado> {
  const { data } = await api.post<HistorialEstado>(
    `/pedidos/${codigo}/estado/`,
    {
      confirmar: true,
    },
  );
  return data;
}

export async function listarHistorialPedido(
  codigo: string,
): Promise<Pagina<HistorialEstado>> {
  const { data } = await api.get<Pagina<HistorialEstado>>(
    `/pedidos/${codigo}/historial/`,
  );
  return data;
}

// --- Prendas del pedido y cierre del total (auditoría C1) -------------------

export interface ServicioCotizable {
  id: number;
  codigo: string;
  nombre: string;
  categoria: string;
  unidad: string;
  tarifa_base: string;
}

export interface ServicioPedido {
  id: number;
  servicio: number;
  servicio_nombre: string;
  cantidad: number;
  precio_unitario: string;
  subtotal: string;
  detalle: string;
  creado_en: string;
}

/** Recorre todas las páginas: el catálogo completo supera los 20 por página. */
export async function listarServiciosCotizables(): Promise<
  Pagina<ServicioCotizable>
> {
  const resultados: ServicioCotizable[] = [];
  let page = 1;
  let data: Pagina<ServicioCotizable>;
  do {
    ({ data } = await api.get<Pagina<ServicioCotizable>>(
      "/servicios/cotizables/",
      { params: { page } },
    ));
    resultados.push(...data.results);
    page += 1;
  } while (data.next && page <= 50);
  return { ...data, next: null, previous: null, results: resultados };
}

export async function listarServiciosPedido(
  codigo: string,
): Promise<ServicioPedido[]> {
  const { data } = await api.get<ServicioPedido[]>(
    `/pedidos/${codigo}/servicios/`,
  );
  return data;
}

export async function agregarServicioPedido(
  codigo: string,
  servicio: number,
  cantidad: number,
): Promise<ServicioPedido> {
  const { data } = await api.post<ServicioPedido>(
    `/pedidos/${codigo}/servicios/`,
    { servicio, cantidad },
  );
  return data;
}

export async function quitarServicioPedido(
  codigo: string,
  lineaId: number,
): Promise<void> {
  await api.delete(`/pedidos/${codigo}/servicios/${lineaId}/`);
}

/** Cantidad o detalle de una prenda cotizada; 409 si el total ya se cerró. */
export async function editarServicioPedido(
  codigo: string,
  lineaId: number,
  datos: { cantidad?: number; detalle?: string },
): Promise<ServicioPedido> {
  const { data } = await api.patch<ServicioPedido>(
    `/pedidos/${codigo}/servicios/${lineaId}/`,
    datos,
  );
  return data;
}

export async function cerrarTotalPedido(codigo: string): Promise<Pedido> {
  const { data } = await api.post<Pedido>(`/pedidos/${codigo}/cerrar-total/`);
  return data;
}

// --- Decisiones de la cliente del 01/12/2026 -------------------------------
// Recepción edita, elimina y asigna pedidos; la costurera agrega fotos del
// trabajo y el personal las consulta. La API decide qué se permite.

export async function editarPedido(
  codigo: string,
  datos: {
    fecha_entrega?: string;
    descripcion?: string;
    prenda?: number;
    cliente?: number;
    costurera?: number | null;
  },
): Promise<Pedido> {
  const { data } = await api.patch<Pedido>(`/pedidos/${codigo}/`, datos);
  return data;
}

/** Solo pedidos «Pendiente» sin abonos ni movimientos (si no, 409). */
export async function eliminarPedido(codigo: string): Promise<void> {
  await api.delete(`/pedidos/${codigo}/`);
}

export interface CostureraDisponible {
  id: number;
  nombre: string;
}

export async function listarCosturerasDisponibles(): Promise<
  CostureraDisponible[]
> {
  const { data } = await api.get<CostureraDisponible[]>(
    "/costureras-disponibles/",
  );
  return data;
}

export async function asignarCosturera(
  codigo: string,
  costurera: number,
): Promise<void> {
  await api.post(`/pedidos/${codigo}/asignar/`, { costurera });
}

export interface FotoPedido {
  id: number;
  estado_pedido: string;
  nota: string;
  subida_por: number;
  subida_por_nombre: string;
  creada_en: string;
}

export async function listarFotosPedido(codigo: string): Promise<FotoPedido[]> {
  const { data } = await api.get<FotoPedido[]>(`/pedidos/${codigo}/fotos/`);
  return data;
}

/** Devuelve la foto como data URL (la API no la publica en una URL abierta). */
export async function obtenerFotoPedido(
  codigo: string,
  id: number,
): Promise<string> {
  const { data } = await api.get<{ imagen: string }>(
    `/pedidos/${codigo}/fotos/${id}/`,
  );
  return data.imagen;
}
