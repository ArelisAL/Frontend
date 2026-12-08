# Frontend — Fran-Costuras

Cliente web del taller de costura **Fran-Costuras** para la **administradora**, la **recepcionista** y la **costurera**
(clientes y medidas, pedidos, cambio de estado, «Mis pedidos», registro de pagos y saldos).
No tiene base de datos ni reglas de negocio: todo se lee y se guarda a través de la API REST del repositorio `Backend`.

Tecnologías: React 18 + TypeScript + Vite, React Router, Axios, Bootstrap 5 + `src/styles/marca.css`.

## Requisitos

- Node.js 20.19 o superior (rama 20), o 22.12 o superior (rama 22+), y npm.
- La API del `Backend` corriendo (en desarrollo, `http://localhost:8000/api/v1`).

## Variable de entorno

Crear el archivo `.env.local` en la raíz del repositorio (no se versiona):

```
VITE_API_URL=http://localhost:8000/api/v1
VITE_GOOGLE_CLIENT_ID=tu-client-id-web.apps.googleusercontent.com
```

Las variables `VITE_*` quedan visibles en el navegador: nunca se ponen secretos en ellas.
Para Google, crea un OAuth Client ID de tipo aplicación web y autoriza como
orígenes JavaScript el dominio HTTPS del Frontend y el puerto local 5173.
Configura el Client ID (no un secreto) aquí y en `GOOGLE_OAUTH_CLIENT_ID` del
Backend. Google es solo para clientes del portal (botón visible únicamente con el
perfil Cliente y en «Crear cuenta»); el personal entra con correo y contraseña.

## Instalar y correr

```bash
npm install
npm run dev        # http://localhost:5173
```

## Probar y verificar

```bash
npm run lint
npm run test       # Vitest + React Testing Library
npm run build      # debe compilar sin errores
```

La vista «Mis pedidos» debe funcionar en celular (360 px de ancho).

Reglas de trabajo y del proyecto: ver `AGENTS.md`.

## Ampliación de alcance

El proyecto también contempla la ampliación aprobada por la cliente en `DERCAS_Fran-Costuras_v1.5-ampliacion.docx` y `.pdf` (§14). La captura de consumos por recepción/administración y la confirmación de «En proceso» por administradora/costurera asignada están implementadas y verificadas en Backend, Frontend, AdminWeb y AppMovil como primera entrega de la Fase A. El resto se entrega por fases según `docs/plan/AMPLIACION-DERCAS-1.5.md`; las decisiones de negocio pendientes siguen bloqueando las funciones dependientes. El DERCAS describe el alcance, no certifica las funciones pendientes.
