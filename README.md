# SNEAK//CTRL

Cliente web React + TypeScript para el catálogo y control de ventas de zapatillas.

---

## Problema que resuelve

SNEAK//CTRL centraliza el catálogo, el stock por talla, las cuentas de compradores y el registro de ventas. Permite consultar el catálogo sin iniciar sesión crear una cuenta comprador desde la web y protege las operaciones administrativas y las compras mediante JWT.

---

## URLs

* **Aplicación desplegada:** https://frontend-eva3.vercel.app
* **API REST desplegada:** https://backend-api-ivory-two.vercel.app/api/

---

## Arquitectura y Flujo del Sistema

```mermaid
flowchart LR
    UI["Cliente React + TypeScript<br/>(frontend-eva3.vercel.app)<br/>• Catálogo & Carrito<br/>• Dashboard Chart.js<br/>• Analista IA"] <-->|"HTTPS / REST + JWT"| API["Backend Django REST<br/>(backend-api-ivory-two.vercel.app)"]
    API <-->|"PostgreSQL / TLS"| DB[("Supabase DB")]
    API -->|"Server-Side API Key"| GROQ["Groq Cloud API"]
```

---

## Consumo de la API y flujo JWT

El cliente usa `src/api/client.ts` para agregar `Authorization: Bearer <access_token>` a las solicitudes protegidas y renovar automáticamente el access token con el refresh token cuando una respuesta devuelve 401.

* **`GET /api/productos/` y `GET /api/producto-tallas/`:** catálogo público.
* **`POST /api/registro/`:** crea una cuenta comprador y entrega tokens JWT.
* **`GET /api/perfil/`:** devuelve el rol y los datos del cliente vinculado.
* **`POST /api/token/`:** inicio de sesión con `username` y `password`.
* **`POST /api/token/refresh/`:** renovación de la sesión.
* **`POST/PATCH/DELETE /api/productos/` y `/api/producto-tallas/`:** inventario solo para administradores.
* **`GET/POST/PATCH/DELETE /api/clientes/`:** gestión de clientes solo para administradores.
* **`GET/POST /api/ventas/`:** el administrador ve ventas globales; el comprador solo sus ventas y puede registrar compras propias.
* **`PATCH/DELETE /api/ventas/` y `/api/venta-detalles/`:** solo para administradores.

El comprador ve el catálogo, el carrito y su historial de compras; los paneles de inventario, ventas globales, analítica y asistente IA solo aparecen para administradores. El perfil del comprador se autocompleta en el checkout.

El POS envía el payload `{ "rut_cliente", "cliente", "items" }`, donde cada item contiene producto, talla y cantidad. Los totales y el descuento de stock se calculan y validan en el backend.

---

## Analítica e IA

Con una sesión JWT iniciada, la navegación Analítica muestra un dashboard con gráficos interactivos de stock e ingresos consultados desde `GET /api/productos/` y `GET /api/ventas/`. La pestaña Analista IA del negocio envía preguntas a `POST /api/asistente-ia/` y muestra la respuesta, el modelo y los conteos devueltos por el backend. Chart.js se instala como dependencia npm; no se requiere una clave de IA en el frontend.

---

## Ejecutar localmente

1. **Instala las dependencias:**
   ```bash
   npm install
   ```

2. **Crea `.env` desde el ejemplo:**
   ```bash
   cp .env.example .env
   ```
   En Windows PowerShell puedes copiarlo manualmente. Para apuntar a otra instancia, cambia la variable:
   ```env
   VITE_API_URL=https://backend-api-ivory-two.vercel.app
   ```

3. **Inicia Vite:**
   ```bash
   npm run dev
   ```

4. **Abre la dirección que muestra Vite, normalmente `http://localhost:5173`.**

---

## Vercel

Configura el Root Directory como `Frontend-Eva3` y define `VITE_API_URL` con la URL pública del backend. `vercel.json` conserva las rutas SPA mediante el rewrite hacia `index.html`.

---

## Comandos

* **`npm run build`:** compila TypeScript y genera `dist`.
* **`npm run lint`:** ejecuta ESLint.

---

## Credenciales de Prueba (Entorno Académico)

Para evaluar los dos perfiles de acceso en **https://frontend-eva3.vercel.app**:

* **Perfil Comprador (`is_staff=False`):**
  * Puede crearse directamente desde la web haciendo clic en **Iniciar sesión $\rightarrow$ Crear cuenta de comprador** (`POST /api/registro/`), o ingresar con una cuenta de prueba registrada en el catálogo.
  * *Permisos:* Consulta de catálogo, carrito, compra con descuento atómico de stock e historial propio. Recibe `403 Forbidden` en endpoints administrativos y de IA.

* **Perfil Administrador (`is_staff=True`):**
  * **Usuario:** `admin` *(o el usuario administrador definido en el entorno de evaluación)*
  * **Contraseña:** `AdminSneak.2026` *(credencial de prueba académica; en ejecución local se crea con `python manage.py createsuperuser`)*
  * *Permisos:* Acceso completo a CRUD de Inventario, Clientes, Ventas Globales, Dashboard `Chart.js` y **Analista IA del Negocio**.

---

## Declaración de Uso de Inteligencia Artificial Generativa

En cumplimiento con los lineamientos de integridad académica de la asignatura, se declara el uso de herramientas de IA generativa (GitHub Copilot y Google Gemini) como apoyo para la implementación de gráficos interactivos con Chart.js, manejo de renovación de tokens JWT y pruebas de interfaz. Todo el código fue revisado, probado y desplegado por el autor.

**Autor:** Eduardo Ignacio Sánchez Palacios