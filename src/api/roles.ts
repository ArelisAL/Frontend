/**
 * Roles del taller (usuarios/models.py del Backend — glosario DERCAS §1.5).
 */

export const ROLES = [
  "administradora",
  "recepcionista",
  "costurera",
  "cliente",
] as const;
export type Rol = (typeof ROLES)[number];

export const ROL_ADMINISTRADORA: Rol = "administradora";
export const ROL_RECEPCIONISTA: Rol = "recepcionista";
export const ROL_COSTURA: Rol = "costurera";
/** Portal del cliente (07/12/2026): solo ve sus propios pedidos y datos. */
export const ROL_CLIENTE: Rol = "cliente";

export function esCliente(rol: string | undefined): boolean {
  return rol === ROL_CLIENTE;
}

export function esAdministradora(rol: string | undefined): boolean {
  return rol === ROL_ADMINISTRADORA;
}

export function rolPermitidoEnFrontend(rol: string | undefined): boolean {
  return (
    rol === ROL_ADMINISTRADORA ||
    rol === ROL_RECEPCIONISTA ||
    rol === ROL_COSTURA ||
    rol === ROL_CLIENTE
  );
}
