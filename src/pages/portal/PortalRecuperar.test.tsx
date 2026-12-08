import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PortalRecuperarPage } from "./PortalAccesoPages";
import { recuperarConGoogle } from "../../api/portal";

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
      Continuar con Google
    </button>
  ),
}));

describe("PortalRecuperarPage con Google", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("VITE_GOOGLE_CLIENT_ID", "cliente-ficticio");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("crea una contraseña nueva verificando con Google", async () => {
    vi.mocked(recuperarConGoogle).mockResolvedValue();
    render(
      <MemoryRouter>
        <PortalRecuperarPage />
      </MemoryRouter>,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Continuar con Google" }),
    );
    await userEvent.type(
      screen.getByLabelText(/Contraseña nueva/),
      "Dedal-Lila-2026",
    );
    await userEvent.type(
      screen.getByLabelText("Repite la contraseña"),
      "Dedal-Lila-2026",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Guardar contraseña" }),
    );
    expect(recuperarConGoogle).toHaveBeenCalledWith(
      "credencial-ficticia",
      "Dedal-Lila-2026",
    );
    expect(await screen.findByRole("status")).toHaveTextContent(/Listo/);
  });

  it("no envía si las contraseñas no coinciden", async () => {
    render(
      <MemoryRouter>
        <PortalRecuperarPage />
      </MemoryRouter>,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Continuar con Google" }),
    );
    await userEvent.type(
      screen.getByLabelText(/Contraseña nueva/),
      "Uno-1234567",
    );
    await userEvent.type(
      screen.getByLabelText("Repite la contraseña"),
      "Dos-1234567",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Guardar contraseña" }),
    );
    expect(recuperarConGoogle).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(/no coinciden/);
  });
});
