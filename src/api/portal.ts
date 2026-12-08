/**
 * Portal del cliente (07/12/2026) — una función por endpoint (AGENTS.md §4.2).
 * Rutas del cliente bajo /api/v1/portal/; rutas del personal para dar acceso,
 * revisar solicitudes y ver respuestas de cotización. Ninguna regla de negocio
 * vive aquí: la API decide y devuelve los importes ya calculados.
 */

import { api } from "./http";
import type { Pagina } from "./clientes";

export interface PerfilCliente {
  nombre: string;
  correo: string | null;
  telefono: string | null;
}

export interface PedidoPortal {
  codigo: string;
  prenda: string;
  descripcion: string;
  estado: string;
  estado_display: string;
  fecha_entrega: string;
  creado_en: string;
  entregado_en: string | null;
}

export interface CambioEstadoPortal {
  estado_anterior: string;
  estado_nuevo: string;
  fecha_hora: string;
}

export interface FotoPortal {
  id: number;
  estado_pedido: string;
  creada_en: string;
}

export interface PedidoPortalDetalle extends PedidoPortal {
  historial: CambioEstadoPortal[];
  fotos: FotoPortal[];
}

export interface Imagen {
  imagen: string;
  tipo: string;
}

export interface LineaCotizacion {
  servicio: string;
  detalle: string;
  cantidad: number;
  precio_unitario: string;
  subtotal: string;
}

export type DecisionCotizacion = "ACEPTADA" | "RECHAZADA";

export interface RespuestaCotizacion {
  decision: DecisionCotizacion;
  comentario: string;
  total_respondido: string;
  respondida_en: string;
}

export interface Cotizacion {
  codigo: string;
  lineas: LineaCotizacion[];
  total: string;
  cerrada: boolean;
  puede_responder: boolean;
  respuesta: RespuestaCotizacion | null;
  nota: string;
}

export interface Abono {
  id: number;
  monto: string;
  fecha: string;
}

export interface EstadoCuenta {
  codigo: string;
  total_cerrado: boolean;
  total: string | null;
  pagado: string;
  saldo: string | null;
  anticipo_definido: boolean;
  abonos: Abono[];
}

export interface Comprobante {
  numero: string;
  codigo_pedido: string;
  cliente: string;
  prenda: string;
  monto: string;
  fecha: string;
  total_pedido: string;
  pagado_a_la_fecha: string;
  saldo_despues: string;
}

export interface TomaMedidaPortal {
  id: number;
  fecha: string;
  categoria: string;
  prenda: string | null;
  valores: { codigo: string; nombre: string; valor_cm: number }[];
}

export interface ServicioReferencial {
  id: number;
  codigo: string;
  nombre: string;
  categoria: string;
  descripcion: string;
  unidad: string;
  tarifa_base: string | null;
  requiere_valoracion: boolean;
}

export type TipoSolicitud = "CITA" | "NUEVO_PEDIDO" | "COTIZACION";
export type EstadoSolicitud = "PENDIENTE" | "APROBADA" | "RECHAZADA";

export interface Solicitud {
  id: number;
  tipo: TipoSolicitud;
  descripcion: string;
  fecha_preferida: string | null;
  estado: EstadoSolicitud;
  respuesta: string;
  revisada_en: string | null;
  creada_en: string;
  tiene_foto: boolean;
  fotos: { id: number; creada_en: string }[];
  servicio: number | null;
  servicio_nombre: string | null;
  /** Lo escribe recepción al aprobar una solicitud de cotización. */
  monto_cotizado: string | null;
}

export interface SolicitudPersonal extends Solicitud {
  cliente_id: number;
  cliente_nombre: string;
  cliente_telefono: string | null;
}

export interface NuevaSolicitud {
  tipo: TipoSolicitud;
  descripcion: string;
  fecha_preferida?: string;
  servicio?: number | null;
  /** Hasta 5 imágenes JPG, PNG o WebP de 2 MB (la API lo valida). */
  fotos?: File[];
}

export interface AccesoPortal {
  tiene_acceso: boolean;
  correo: string | null;
  /** El cliente ya tiene contraseña (temporal o propia); si no, entra con Google. */
  tiene_contrasena: boolean;
  debe_cambiar_contrasena: boolean;
}

/* --- Cliente ------------------------------------------------------------ */

export async function obtenerPerfilCliente(): Promise<PerfilCliente> {
  return (await api.get<PerfilCliente>("/portal/perfil/")).data;
}

export async function listarMisPedidos(
  pagina = 1,
): Promise<Pagina<PedidoPortal>> {
  return (
    await api.get<Pagina<PedidoPortal>>("/portal/pedidos/", {
      params: { page: pagina },
    })
  ).data;
}

export async function obtenerMiPedido(
  codigo: string,
): Promise<PedidoPortalDetalle> {
  return (
    await api.get<PedidoPortalDetalle>(
      `/portal/pedidos/${encodeURIComponent(codigo)}/`,
    )
  ).data;
}

export async function obtenerFotoMiPedido(
  codigo: string,
  fotoId: number,
): Promise<Imagen> {
  return (
    await api.get<Imagen>(
      `/portal/pedidos/${encodeURIComponent(codigo)}/fotos/${fotoId}/`,
    )
  ).data;
}

export async function obtenerCotizacion(codigo: string): Promise<Cotizacion> {
  return (
    await api.get<Cotizacion>(
      `/portal/pedidos/${encodeURIComponent(codigo)}/cotizacion/`,
    )
  ).data;
}

export async function responderCotizacion(
  codigo: string,
  decision: DecisionCotizacion,
  comentario: string,
): Promise<Cotizacion> {
  return (
    await api.post<Cotizacion>(
      `/portal/pedidos/${encodeURIComponent(codigo)}/cotizacion/respuesta/`,
      { decision, comentario },
    )
  ).data;
}

export async function obtenerEstadoCuenta(
  codigo: string,
): Promise<EstadoCuenta> {
  return (
    await api.get<EstadoCuenta>(
      `/portal/pedidos/${encodeURIComponent(codigo)}/pagos/`,
    )
  ).data;
}

export async function obtenerComprobante(
  codigo: string,
  pagoId: number,
): Promise<Comprobante> {
  return (
    await api.get<Comprobante>(
      `/portal/pedidos/${encodeURIComponent(codigo)}/pagos/${pagoId}/comprobante/`,
    )
  ).data;
}

export async function listarMisMedidas(): Promise<TomaMedidaPortal[]> {
  return (await api.get<TomaMedidaPortal[]>("/portal/medidas/")).data;
}

/** Recorre todas las páginas del catálogo referencial. */
export async function listarServiciosReferenciales(): Promise<
  ServicioReferencial[]
> {
  const todos: ServicioReferencial[] = [];
  for (let pagina = 1; pagina <= 50; pagina += 1) {
    const { data } = await api.get<Pagina<ServicioReferencial>>(
      "/portal/servicios/",
      { params: { page: pagina } },
    );
    todos.push(...data.results);
    if (!data.next) break;
  }
  return todos;
}

export async function listarMisSolicitudes(): Promise<Pagina<Solicitud>> {
  return (await api.get<Pagina<Solicitud>>("/portal/solicitudes/")).data;
}

export async function crearSolicitud(
  datos: NuevaSolicitud,
): Promise<Solicitud> {
  const formulario = new FormData();
  formulario.append("tipo", datos.tipo);
  formulario.append("descripcion", datos.descripcion);
  if (datos.fecha_preferida)
    formulario.append("fecha_preferida", datos.fecha_preferida);
  if (datos.servicio) formulario.append("servicio", String(datos.servicio));
  for (const foto of datos.fotos ?? []) formulario.append("fotos", foto);
  return (await api.post<Solicitud>("/portal/solicitudes/", formulario)).data;
}

export async function obtenerFotoMiSolicitud(
  id: number,
  fotoId: number,
): Promise<Imagen> {
  return (await api.get<Imagen>(`/portal/solicitudes/${id}/fotos/${fotoId}/`))
    .data;
}

/** Envía el enlace de recuperación (responde igual exista o no el correo). */
export async function solicitarRecuperacion(email: string): Promise<void> {
  // portal: true → la API solo envía el enlace a cuentas de cliente (08/12/2026).
  await api.post("/auth/recuperar-contrasena/", { email, portal: true });
}

/** POST /api/v1/auth/google/recuperar-contrasena/ — nueva contraseña probando
 * con Google que el correo es del cliente (sin correo de recuperación). */
export async function recuperarConGoogle(
  credential: string,
  nuevaContrasena: string,
): Promise<void> {
  await api.post("/auth/google/recuperar-contrasena/", {
    credential,
    nueva_contrasena: nuevaContrasena,
  });
}

export async function restablecerContrasena(
  uid: string,
  token: string,
  nuevaContrasena: string,
): Promise<void> {
  await api.post("/auth/restablecer-contrasena/", {
    uid,
    token,
    nueva_contrasena: nuevaContrasena,
  });
}

/* --- Personal del taller ------------------------------------------------ */

export async function obtenerAccesoPortal(
  clienteId: number,
): Promise<AccesoPortal> {
  return (await api.get<AccesoPortal>(`/clientes/${clienteId}/acceso-portal/`))
    .data;
}

/** Crea o reactiva la cuenta del portal sin enviar correos. Con
 * `passwordTemporal` además fija (o restablece) una contraseña temporal que el
 * cliente debe cambiar en su primer ingreso. */
export async function darAccesoPortal(
  clienteId: number,
  passwordTemporal?: string,
): Promise<AccesoPortal> {
  return (
    await api.post<AccesoPortal>(
      `/clientes/${clienteId}/acceso-portal/`,
      passwordTemporal ? { password_temporal: passwordTemporal } : {},
    )
  ).data;
}

export async function quitarAccesoPortal(
  clienteId: number,
): Promise<AccesoPortal> {
  return (
    await api.delete<AccesoPortal>(`/clientes/${clienteId}/acceso-portal/`)
  ).data;
}

export async function listarSolicitudesClientes(
  estado?: EstadoSolicitud,
  tipo?: TipoSolicitud,
): Promise<Pagina<SolicitudPersonal>> {
  const params: Record<string, string> = {};
  if (estado) params.estado = estado;
  if (tipo) params.tipo = tipo;
  return (
    await api.get<Pagina<SolicitudPersonal>>("/solicitudes-cliente/", {
      params,
    })
  ).data;
}

export async function obtenerFotoSolicitud(
  id: number,
  fotoId: number,
): Promise<Imagen> {
  return (await api.get<Imagen>(`/solicitudes-cliente/${id}/fotos/${fotoId}/`))
    .data;
}

export async function revisarSolicitud(
  id: number,
  decision: "APROBADA" | "RECHAZADA",
  respuesta: string,
  montoCotizado?: string,
): Promise<SolicitudPersonal> {
  return (
    await api.post<SolicitudPersonal>(`/solicitudes-cliente/${id}/revisar/`, {
      decision,
      respuesta,
      ...(montoCotizado ? { monto_cotizado: montoCotizado } : {}),
    })
  ).data;
}

/** null cuando el cliente todavía no respondió (HTTP 204). */
export async function obtenerRespuestaCotizacion(
  codigo: string,
): Promise<RespuestaCotizacion | null> {
  const respuesta = await api.get<RespuestaCotizacion | "">(
    `/pedidos/${encodeURIComponent(codigo)}/respuesta-cotizacion/`,
  );
  return respuesta.status === 204 || !respuesta.data ? null : respuesta.data;
}

/* Solicitudes de cuenta del portal (08/12/2026): los clientes crean su cuenta
 * y recepción la aprueba o rechaza antes de que puedan entrar. */
export type EstadoSolicitudCuenta = "PENDIENTE" | "APROBADA" | "RECHAZADA";

export interface SolicitudCuenta {
  id: number;
  nombre: string;
  correo: string;
  metodo: "CORREO" | "GOOGLE";
  estado: EstadoSolicitudCuenta;
  creada_en: string;
  revisada_en: string | null;
  revisada_por_nombre: string | null;
  motivo: string;
  ficha_existente: {
    id: number;
    nombre: string;
    telefono: string | null;
  } | null;
}

export interface PaginaSolicitudesCuenta extends Pagina<SolicitudCuenta> {
  pendientes: number;
}

export async function listarSolicitudesCuenta(
  estado?: EstadoSolicitudCuenta,
): Promise<PaginaSolicitudesCuenta> {
  return (
    await api.get<PaginaSolicitudesCuenta>("/solicitudes-cuenta/", {
      params: estado ? { estado } : {},
    })
  ).data;
}

export async function aprobarSolicitudCuenta(
  id: number,
): Promise<SolicitudCuenta> {
  return (await api.post<SolicitudCuenta>(`/solicitudes-cuenta/${id}/aprobar/`))
    .data;
}

export async function rechazarSolicitudCuenta(
  id: number,
  motivo: string,
): Promise<SolicitudCuenta> {
  return (
    await api.post<SolicitudCuenta>(`/solicitudes-cuenta/${id}/rechazar/`, {
      motivo,
    })
  ).data;
}
