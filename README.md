# SNEAK//CTRL

Cliente web React + TypeScript para el catálogo y control de ventas de zapatillas.

## Problema que resuelve

SNEAK//CTRL centraliza el catálogo, el stock por talla, los clientes identificados
por RUT y el registro de ventas. Permite consultar el catálogo sin iniciar sesión
y protege las operaciones administrativas y el POS mediante JWT.

## URLs

- Aplicación desplegada: **https://frontend-eva3.vercel.app**
- API REST desplegada: **https://backend-api-ivory-two.vercel.app/api/**

## Consumo de la API y flujo JWT

El cliente usa `src/api/client.ts` para agregar `Authorization: Bearer <access_token>`
a las solicitudes protegidas y renovar automáticamente el access token con el
refresh token cuando una respuesta devuelve `401`.

- `GET /api/productos/` y `GET /api/producto-tallas/`: catálogo público.
- `POST /api/token/`: inicio de sesión con `username` y `password`.
- `POST /api/token/refresh/`: renovación de la sesión.
- `GET/POST/PATCH/DELETE /api/productos/` y `/api/producto-tallas/`: inventario protegido.
- `GET/POST/PATCH/DELETE /api/clientes/`: gestión protegida de clientes.
- `GET/POST/PATCH/DELETE /api/ventas/`: historial y registro protegido del POS.

El POS envía el payload `{ "rut_cliente", "cliente", "items" }`, donde cada item
contiene `producto`, `talla` y `cantidad`. Los totales y el descuento de stock
se calculan y validan en el backend.

## Analítica e IA

Con una sesión JWT iniciada, la navegación **Analítica** muestra un dashboard
con gráficos interactivos de stock e ingresos consultados desde
`GET /api/productos/` y `GET /api/ventas/`. La pestaña **Analista IA del
negocio** envía preguntas a `POST /api/asistente-ia/` y muestra la respuesta,
el modelo y los conteos devueltos por el backend. Chart.js se instala como
dependencia npm; no se requiere una clave de IA en el frontend.

## Ejecutar localmente

1. Instala las dependencias:

   ```bash
   npm install
   ```

2. Crea `.env` desde el ejemplo:

   ```bash
   cp .env.example .env
   ```

   En Windows PowerShell puedes copiarlo manualmente. Para apuntar a otra
   instancia, cambia la variable:

   ```env
   VITE_API_URL=https://backend-api-ivory-two.vercel.app
   ```

3. Inicia Vite:

   ```bash
   npm run dev
   ```

4. Abre la dirección que muestra Vite, normalmente `http://localhost:5173`.

## Vercel

Configura el Root Directory como `Frontend-Eva3` y define `VITE_API_URL` con la
URL pública del backend. `vercel.json` conserva las rutas SPA mediante el rewrite
hacia `index.html`.

## Comandos

- `npm run build`: compila TypeScript y genera `dist`.
- `npm run lint`: ejecuta ESLint.
