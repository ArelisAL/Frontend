import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PortalCrearCuentaPage } from "./PortalAccesoPages";
import {
  cerrarSesion,
  loginConGoogle,
  obtenerUsuarioActual,
  registrarCliente,
} from "../../api/auth";

vi.mock("../../api/auth", () => ({
  cerrarSesion: vi.fn(),
  esSolicitudEnviada: (r: { estado?: string }) => r?.estado === "PENDIENTE",
  loginConGoogle: vi.fn(),
  obtenerUsuarioActual: vi.fn(),
  registrarCliente: vi.fn(),
}));
vi.mock("../../api/portal", () => ({
  recuperarConGoogle: vi.fn(),
  restablecerContrasena: vi.fn(),
  solicitarRecuperacion: vi.fn(),
}));
vi.mock("@react-oauth/google", () => ({
  GoogleLogin: ({
    onSuccess,
  }: {
    onSuccess: (r: { credential?: string }) => void;
  }) => (
    <button
      type="button"
      onClick={() => onSuccess({ credential: "credencial-ficticia" })}
    >
      Registrarse con Google
    </button>
  ),
}));
const mockNavigate = vi.hoisted(() => vi.fn());
vi.mock("react-router-dom", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router-dom")>();
  return { ...actual, useNavigate: () => mockNavigate };
});

const cliente = {
  id: 3,
  nombre: "Lucía",
  email: "lucia@correo.test",
  rol: "cliente",
  activo: true,
  debe_cambiar_contraseña: false,
};

const PENDIENTE = {
  estado: "PENDIENTE" as const,
  detalle: "Recibimos tu solicitud. Recepción revisará tu cuenta.",
};

function renderPagina(onAutenticado = vi.fn()) {
  render(
    <MemoryRouter>
      <PortalCrearCuentaPage onAutenticado={onAutenticado} />
    </MemoryRouter>,
  );
  return onAutenticado;
}

async function llenar(clave = "Aguja-Lila-2026", repetida = clave) {
  await userEvent.type(screen.getByLabelText("Nombre completo"), "Lucía");
  await userEvent.type(
    screen.getByLabelText("Correo electrónico"),
    "lucia@correo.test",
  );
  await userEvent.type(screen.getByLabelText(/^Contraseña/), clave);
  await userEvent.type(screen.getByLabelText("Repite la contraseña"), repetida);
  await userEvent.click(screen.getByRole("button", { name: "Crear cuenta" }));
}

describe("PortalCrearCuentaPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("VITE_GOOGLE_CLIENT_ID", "cliente-ficticio");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("crea la cuenta con correo y queda en revisión de recepción", async () => {
    vi.mocked(registrarCliente).mockResolvedValue(PENDIENTE);
    const onAutenticado = renderPagina();
    await llenar();
    expect(registrarCliente).toHaveBeenCalledWith({
      nombre: "Lucía",
      email: "lucia@correo.test",
      password: "Aguja-Lila-2026",
    });
    expect(
      await screen.findByRole("heading", {
        name: "Tu cuenta está en revisión",
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Recepción revisará");
    expect(onAutenticado).not.toHaveBeenCalled();
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("con Google y sin cuenta también queda en revisión", async () => {
    vi.mocked(loginConGoogle).mockResolvedValue(PENDIENTE);
    const onAutenticado = renderPagina();
    await userEvent.click(
      screen.getByRole("button", { name: "Registrarse con Google" }),
    );
    expect(
      await screen.findByRole("heading", {
        name: "Tu cuenta está en revisión",
      }),
    ).toBeInTheDocument();
    expect(obtenerUsuarioActual).not.toHaveBeenCalled();
    expect(onAutenticado).not.toHaveBeenCalled();
  });

  it("no envía si las contraseñas no coinciden", async () => {
    renderPagina();
    await llenar("Aguja-Lila-2026", "Otra-Clave-2026");
    expect(registrarCliente).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("no coinciden");
  });

  it("muestra el aviso de la API (correo de una ficha del taller)", async () => {
    vi.mocked(registrarCliente).mockRejectedValue({
      isAxiosError: true,
      response: {
        status: 409,
        data: {
          error: "conflicto",
          detalle: "Ese correo ya está registrado en el taller.",
        },
      },
    });
    renderPagina();
    await llenar();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Ese correo ya está registrado en el taller.",
    );
  });

  it("con Google y cuenta ya aprobada entra al portal", async () => {
    vi.mocked(loginConGoogle).mockResolvedValue({ access: "a", refresh: "r" });
    vi.mocked(obtenerUsuarioActual).mockResolvedValue(cliente);
    const onAutenticado = renderPagina();
    await userEvent.click(
      screen.getByRole("button", { name: "Registrarse con Google" }),
    );
    expect(loginConGoogle).toHaveBeenCalledWith("credencial-ficticia");
    expect(onAutenticado).toHaveBeenCalledWith(cliente);
  });

  it("si la cuenta no es de cliente, cierra la sesión", async () => {
    vi.mocked(loginConGoogle).mockResolvedValue({ access: "a", refresh: "r" });
    vi.mocked(obtenerUsuarioActual).mockResolvedValue({
      ...cliente,
      rol: "recepcionista",
    });
    const onAutenticado = renderPagina();
    await userEvent.click(
      screen.getByRole("button", { name: "Registrarse con Google" }),
    );
    expect(cerrarSesion).toHaveBeenCalled();
    expect(onAutenticado).not.toHaveBeenCalled();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "solo para clientes",
    );
  });
});
