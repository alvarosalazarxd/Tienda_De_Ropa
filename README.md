Participantes
1.Alvaro Salazar
2.Martin Ortiz
3.Nicolas Ruiz



























# Tienda de Ropa — Moda & Estilo (Full Stack II · DSY1104)

Aplicación web e-commerce Full Stack compuesta por un **frontend en React + TypeScript + Vite**, un **API Gateway en Spring Cloud Gateway MVC** con **autenticación y autorización JWT (HS256 + BCrypt)** y **4 microservicios independientes en Spring Boot 4 + MySQL**.

---

## Arquitectura General

```text
React + TypeScript + Vite (:5173)
        │  Authorization: Bearer <authToken>
        ▼
API Gateway — Spring Cloud Gateway MVC (:8080)  [CORS + JwtAuthFilter]
   ├── /api/login, /api/protected/**, /api/usuarios/**  ──► ms-usuario  (:8081) ──► db_usuario
   ├── /api/pedidos/**                                  ──► ms-pedido   (:8083) ──► db_pedido
   ├── /api/carrito/**                                  ──► ms-carrito  (:8084) ──► db_carrito
   └── /api/productos/**                                ──► ms-producto (:8085) ──► db_producto
```

---

## Servicios, Puertos y Swagger UI

| Servicio | Carpeta | Puerto | Base de Datos | Swagger UI / Estado |
| :--- | :--- | :---: | :--- | :--- |
| **API Gateway** | `Tienda_De_Ropa-ms-alvaro/ms-alvaro/gateway` | `8080` | — | `http://localhost:8080/api/gateway/estado` |
| **ms-usuario** | `Tienda_De_Ropa-ms-alvaro/ms-alvaro/usuario` | `8081` | `db_usuario` | `http://localhost:8081/swagger-ui.html` |
| **ms-pedido** | `Tienda_De_Ropa-ms-alvaro/ms-alvaro/pedido/pedido` | `8083` | `db_pedido` | `http://localhost:8083/swagger-ui.html` |
| **ms-carrito** | `Tienda_De_Ropa-ms-alvaro/ms-alvaro/carrito/carrito` | `8084` | `db_carrito` | `http://localhost:8084/swagger-ui.html` |
| **ms-producto** | `Tienda_De_Ropa-ms-alvaro/ms-alvaro/producto/producto` | `8085` | `db_producto` | `http://localhost:8085/swagger-ui.html` |
| **Frontend React** | `tienda_ropa_react` | `5173` | — | `http://localhost:5173` |

---

## Funcionalidades Destacadas

- **Autenticación JWT y Control de Roles:**
  - `POST /api/login` valida contraseñas con **BCrypt** y emite un token JWT firmado con **HS256** (`nimbus-jose-jwt`, expiración de 1 hora).
  - `GET /api/protected` y `GET /api/protected/admin` verifican el token en tiempo real desde `ProtectedRoutes.tsx`.
  - El API Gateway valida `Authorization: Bearer <token>` en `JwtAuthFilter` para rutas privadas (favoritos, panel administrador, CRUD de productos, gestión de pedidos/reembolsos y usuarios).
- **Catálogo, Búsqueda, Filtros y Paginación:** búsqueda en tiempo real, filtros por categoría, ordenamiento y paginación en `ProductoList.tsx`.
- **Ciclo Completo de Compras y Reembolsos:**
  - Carrito persistente en MySQL para invitados y usuarios registrados (con migración automática al iniciar sesión y control de stock).
  - Pago con tarjeta de prueba (`4242 4242 4242 4242`, vencimiento `12/99`, CVV `123` → estado `PAGADO`) o transferencia bancaria (`PENDIENTE`).
  - Flujo de estados: `PENDIENTE` → `PAGADO` → `PREPARANDO` → `ENVIADO` → `ENTREGADO`, más `CANCELADO` y `REEMBOLSADO` (reembolso total o parcial por ítem con reposición automática de stock).
  - Retiro lógico (`activo = false`) y reactivación de productos conservando nombres históricos en pedidos.
- **UX Profesional y Resiliencia:** pantallas de carga con skeletons shimmer, spinners en botones, overlay de procesamiento en checkout, `ErrorBoundary` global y manejo centralizado de excepciones (`@RestControllerAdvice`) en los 4 microservicios.

---

## Cómo Ejecutar Localmente

### 1. Base de datos
Inicia **MySQL** en **XAMPP** (puerto `3306`, usuario `root` sin contraseña por defecto). Las tablas y el usuario administrador inicial se crean automáticamente al iniciar.

### 2. Backend (Gateway + 4 Microservicios)
- **Opción recomendada (VS Code):** Abre la carpeta `Tienda_De_Ropa-ms-alvaro`, presiona `Ctrl + Shift + D`, elige **"Iniciar Gateway y los 4 Microservicios"** y presiona **Play (`▷`)**.
- **Opción terminal:**
  ```bash
  # En terminales separadas dentro de Tienda_De_Ropa-ms-alvaro/ms-alvaro:
  cd usuario && ./mvnw spring-boot:run
  cd producto/producto && ./mvnw spring-boot:run
  cd carrito/carrito && ./mvnw spring-boot:run
  cd pedido/pedido && ./mvnw spring-boot:run
  cd gateway && ./mvnw spring-boot:run
  ```
- Para personalizar el secreto JWT en producción, copia `Tienda_De_Ropa-ms-alvaro/ms-alvaro/.env.example` y exporta `JWT_SECRET` (mínimo 32 caracteres).

### 3. Frontend React
```bash
cd tienda_ropa_react
npm install
npm run dev
```
Abre `http://localhost:5173`. Para apuntar a un backend remoto (AWS EC2 / Azure), copia `tienda_ropa_react/.env.example` a `.env` y define `VITE_API_BASE_URL`.

### Credenciales de Prueba
- **Administrador:** `admin@modaestilo.cl` / `admin123`
- **Tarjeta demo (checkout):** `4242 4242 4242 4242` · Vencimiento `12/99` · CVV `123`

---

## Pruebas Automatizadas, Cobertura y Postman

### Pruebas Unitarias Frontend (Vitest + React Testing Library + Coverage)
Incluye **20 pruebas unitarias** con mocks y reporte de cobertura V8 (Sprints 9 y 10 / EP2):

```bash
cd tienda_ropa_react
npm install
npm test                # Ejecuta las 20 pruebas unitarias
npm run test:coverage   # Genera reporte de cobertura en coverage/index.html
```

- Documentación y matriz de trazabilidad: [`docs/Reporte_Pruebas_y_Cobertura.md`](docs/Reporte_Pruebas_y_Cobertura.md)
- Guía de presentación oral alineada a la rúbrica: [`docs/Guia_Presentacion_Examen_Transversal.md`](docs/Guia_Presentacion_Examen_Transversal.md)

### Pruebas Unitarias e Integración Backend (JUnit 5 + H2)
```bash
cd Tienda_De_Ropa-ms-alvaro/ms-alvaro
(cd usuario && ./mvnw test)
(cd gateway && ./mvnw test)
(cd producto/producto && ./mvnw test)
(cd pedido/pedido && ./mvnw test)
(cd carrito/carrito && ./mvnw test)
```

### Colección Postman
Importa [`docs/ModaEstilo_Postman_Collection.json`](docs/ModaEstilo_Postman_Collection.json) en Postman.
1. Ejecuta primero **02 - Autenticación JWT → Login Admin** (el script de prueba guarda automáticamente `{{authToken}}`).
2. Luego ejecuta las pruebas CRUD de Productos, Carrito, Pedidos/Reembolsos y Usuarios/Favoritos.
