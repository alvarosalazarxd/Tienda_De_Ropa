# Guía de Presentación y Defensa Oral — Examen Transversal (DSY1104)

En las rúbricas del curso (**EP1, EP2 y EP3**), el **60% del puntaje** corresponde a la demostración y explicación oral. Esta guía resume qué mostrar y qué explicar en vivo para cubrir **el 100% de los indicadores**.

---

## Checklist Previo a la Presentación (5 minutos antes)

1. Encender **MySQL** en **XAMPP** (puerto `3306`).
2. En VS Code (`Tienda_De_Ropa-ms-alvaro`), abrir **Run & Debug** → ejecutar **"Iniciar Gateway y los 4 Microservicios"** (`8080`, `8081`, `8083`, `8084`, `8085`).
3. En otra terminal dentro de `tienda_ropa_react`:
   ```bash
   npm install
   npm run dev
   ```
4. Tener abiertas en el navegador estas pestañas listas:
   - `http://localhost:5173` (Tienda React)
   - `http://localhost:8080/api/gateway/estado` (Estado del Gateway)
   - `http://localhost:8085/swagger-ui.html` (Swagger Productos) y `http://localhost:8081/swagger-ui.html` (Swagger Usuarios/JWT)
   - `tienda_ropa_react/coverage/index.html` (generado previamente con `npm run test:coverage`)

---

## Guion de Demostración Punto por Punto (alineado a la Rúbrica)

### 1. Arquitectura Frontend SPA, Componentes y Responsividad (`IE2.1.1` – `IE2.1.4`)
- **Mostrar:** Navegación SPA sin recarga (`Inicio` → `Catálogo` con búsqueda, filtros y paginación → `Detalle de producto` con parámetro `/productos/:id` → `Bolsa` → `Checkout` → ruta inexistente `404`).
- **Explicar en código:**
  - Separación en capas: `src/pages/`, `src/components/` (`ProductCard`, `Navbar`, `LoadingState`, `ErrorBoundary`), `src/hooks/` (`useProductos`, `useCarrito`, `usePedidos`, `useUsuarios`) y `src/services/`.
  - Uso real de **TypeScript** (`Producto`, `Pedido`, `Usuario`, `ProductCardProps`).
  - Diseño responsivo con **Bootstrap 5** + CSS personalizado externo (`src/styles.css`, skeletons shimmer y adaptación móvil usando DevTools).

### 2. Pruebas Unitarias, Mocks y Cobertura (`IE2.2.1`, `IE2.2.2`, `IE2.3.1`, `IE2.3.2`)
- **Mostrar en terminal:**
  ```bash
  cd tienda_ropa_react
  npm run test:coverage
  ```
- **Explicar:**
  - Son **20 pruebas unitarias** en **Vitest + React Testing Library** (superando las 10 exigidas) trazables a criterios de aceptación positivos y negativos (ver `docs/Reporte_Pruebas_y_Cobertura.md`).
  - Explicar el uso de **mocks** (`vi.mock` para servicios/hooks y `vi.spyOn(globalThis, 'fetch')` para simular `200`/`403` en `ProtectedRoutes`).
  - Abrir `coverage/index.html` y mostrar el porcentaje de cobertura.
  - Mostrar también las pruebas JUnit 5 del backend (`./mvnw test` en `usuario` y `gateway`).

### 3. Backend Spring Boot, MySQL, CRUD y Swagger (`IE3.1.1`, `IE3.1.2`, `IE3.2.1`, `IE3.2.3`)
- **Mostrar:** `http://localhost:8085/swagger-ui.html` y `http://localhost:8083/swagger-ui.html` (OpenAPI 3 + esquema `bearerAuth`).
- **Explicar:**
  - Arquitectura de **4 microservicios + API Gateway** (`8080`) conectados a **MySQL** con Spring Data JPA (`model` → `repository` → `service` → `controller`).
  - Manejo global de excepciones con `@RestControllerAdvice` (`ErroresController.java`).
  - Operaciones CRUD completas (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`), lógica de stock, retiro lógico (`activo = false`) y reembolsos totales/parciales.

### 4. Integración Backend ↔ Frontend con Axios (`IE3.2.2`, `IE3.2.4`)
- **Mostrar:** En DevTools → pestaña **Network**, crear o editar un producto en `/admin` o finalizar una compra en `/checkout` (tarjeta demo `4242 4242 4242 4242`, `12/99`, `123`).
- **Explicar:**
  - Flujo completo: `React → Hook → Service Axios (api.config.ts) → API Gateway (:8080, CORS + JwtAuthFilter) → Microservicio Spring Boot → MySQL → Respuesta JSON`.
  - Mostrar también la colección Postman (`docs/ModaEstilo_Postman_Collection.json`) si el docente solicita probar endpoints directamente.

### 5. Autenticación JWT, Roles, Persistencia tras Recarga y Restricciones (`IE3.3.1` – `IE3.3.6`)
- **Demostración en vivo (4 pasos clave):**
  1. **Sin sesión:** intentar entrar a `http://localhost:5173/admin` o `/favoritos` → `ProtectedRoutes` redirige automáticamente a `/login`.
  2. **Login como `CLIENTE`:** mostrar en DevTools → `Application → Local Storage` el token JWT guardado en `authToken`; mostrar que en `Navbar` **no** aparece `Panel Admin`, y si se escribe `/admin` manualmente en la URL, `GET /api/protected/admin` devuelve `403` y la app muestra **"Acceso restringido"**.
  3. **Login como `ADMIN` (`admin@modaestilo.cl` / `admin123`):** mostrar en `Network` el header `Authorization: Bearer <token>`, entrar a `/admin`, **presionar `F5` (recargar página)** y demostrar que la sesión **persiste** de forma segura revalidando el JWT en el servidor.
  4. **Seguridad en Backend:** demostrar (o citar `JwtAuthFilterTest` / Postman) que llamar `POST /api/productos` sin token devuelve `401` y con token `CLIENTE` devuelve `403`; las contraseñas se almacenan encriptadas con **BCrypt** y el JWT usa firma **HS256** (`nimbus-jose-jwt`) con expiración de 1 hora.
