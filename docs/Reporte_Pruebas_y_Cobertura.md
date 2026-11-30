# Reporte de Pruebas Unitarias, Mocks y Cobertura — Moda & Estilo (DSY1104)

Este documento respalda el cumplimiento de los **Sprints 9 y 10** de la planificación del curso y los indicadores **IE2.2.1, IE2.2.2, IE2.3.1 y IE2.3.2** (pruebas unitarias, mocks, análisis de resultados y cobertura de código), además de la batería de pruebas JUnit 5 del backend.

---

## 1. Configuración del Entorno de Pruebas (Frontend)

- **Runner y motor de cobertura:** `Vitest 1.6` + `@vitest/coverage-v8` (`tienda_ropa_react/vitest.config.ts`)
- **Pruebas de componentes y DOM:** `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event` y `jsdom`
- **Setup global:** `tienda_ropa_react/src/test/setup.ts` (limpieza automática del DOM y de `localStorage` después de cada caso con `afterEach`)

### Comandos de Ejecución

```bash
cd tienda_ropa_react
npm install                # Instala Vitest, RTL, jsdom y coverage-v8 (primera vez)
npm test                   # Ejecuta las 20 pruebas unitarias en modo CI (vitest run)
npm run test:watch         # Modo interactivo para demostrar un fallo controlado en vivo
npm run test:coverage      # Genera el reporte de cobertura en consola y en coverage/index.html
```

---

## 2. Matriz de Trazabilidad: Criterios de Aceptación → Pruebas Unitarias (20 Casos)

| # | Archivo de Prueba | Caso Evaluado (Criterio de Aceptación) | Tipo | Mocks Utilizados |
| :-: | :--- | :--- | :---: | :--- |
| 1 | `ProductCard.test.tsx` | Renderiza nombre, categoría, precio CLP, descripción y enlace a `/productos/:id` | Positivo | `MemoryRouter` |
| 2 | `ProductCard.test.tsx` | Muestra alerta `Últimas X u.` cuando el stock es menor o igual al stock mínimo | Positivo | Props tipadas `Producto` |
| 3 | `ProductCard.test.tsx` | Muestra badge `Agotado` con stock `0` y oculta descripción con prop `mostrarDescripcion={false}` | Negativo / Borde | Props tipadas `Producto` |
| 4 | `LoadingAndError.test.tsx` | `SpinnerPantalla` renderiza mensaje, subtítulo y rol accesible `status` | Positivo | — |
| 5 | `LoadingAndError.test.tsx` | `OverlayProcesando` solo aparece cuando `visible={true}` | Positivo / Negativo | `rerender` |
| 6 | `LoadingAndError.test.tsx` | `ErrorBoundary` captura una excepción de renderizado y muestra pantalla de recuperación | Negativo | `vi.spyOn(console, 'error')` |
| 7 | `Navbar.test.tsx` | Sin sesión activa muestra `Iniciar Sesión`, `Registrarse`, contador de bolsa y oculta `Panel Admin` | Positivo | `vi.mock('../hooks/useCarrito')` |
| 8 | `Navbar.test.tsx` | Con sesión `CLIENTE` muestra perfil y `Mis favoritos`, pero oculta `Panel Admin` | Restricción Rol | `vi.mock('../hooks/useCarrito')` + `localStorage` |
| 9 | `Navbar.test.tsx` | Con sesión `ADMIN` muestra `Panel Admin` y al cerrar sesión limpia `authToken` y `usuario_activo` | Positivo / Seguridad | `vi.mock('../hooks/useCarrito')` + `localStorage` |
| 10 | `LoginAndRegistro.test.tsx` | `LoginPage` muestra error si se envía el formulario vacío sin invocar la API | Negativo | `vi.mock('../services/usuario.service')` |
| 11 | `LoginAndRegistro.test.tsx` | `LoginPage` guarda `authToken` en `localStorage` y redirige a `/admin` al autenticar un `ADMIN` | Positivo | Mock de `UsuarioService.login` y `CarritoService` |
| 12 | `LoginAndRegistro.test.tsx` | `LoginPage` muestra error amigable cuando las credenciales son rechazadas y no guarda token | Negativo | Mock rechazo promesa `login` |
| 13 | `LoginAndRegistro.test.tsx` | `RegistroPage` rechaza contraseñas `< 6` caracteres y contraseñas distintas antes de llamar a la API | Negativo | Mock de `UsuarioService.crear` |
| 14 | `ProtectedRoutes.test.tsx` | Redirige a `/login` cuando no existe `authToken` en `localStorage` | Negativo / Seguridad | `MemoryRouter` |
| 15 | `ProtectedRoutes.test.tsx` | Permite acceso al `<Outlet />` cuando `GET /api/protected` responde `200 OK` con `Bearer` | Positivo / JWT | `vi.spyOn(globalThis, 'fetch')` |
| 16 | `ProtectedRoutes.test.tsx` | Muestra `Acceso restringido` cuando un `CLIENTE` intenta entrar a `/admin` (`403`) | Negativo / Rol | `vi.spyOn(globalThis, 'fetch')` |
| 17 | `CarritoYServicios.test.tsx` | `CarritoPage` calcula totales, deshabilita `+` en stock máximo y muestra alerta al exceder stock | Positivo / Negativo | `vi.mock` de `useCarrito` y `useProductos` |
| 18 | `CarritoYServicios.test.tsx` | `CarritoPage` muestra pantalla de carrito vacío cuando no existen ítems | Borde | `vi.mock` de `useCarrito` |
| 19 | `CarritoYServicios.test.tsx` | `obtenerTransicionesEstadoPedido` valida el ciclo de vida y bloquea cambios en `CANCELADO`/`REEMBOLSADO` | Positivo / Negativo | — |
| 20 | `CarritoYServicios.test.tsx` | Helpers de producto y pedido conservan nombres históricos y detectan retiro lógico (`activo: false`) | Positivo / Negativo | — |

---

## 3. Estrategia de Mocks y Aislamiento

Para garantizar pruebas rápidas, determinísticas y sin dependencia de MySQL ni de los microservicios levantados:
1. **Mock de servicios Axios (`vi.mock` con `importOriginal`):** se mockean únicamente los métodos de red (`UsuarioService.login`, `crear`, `CarritoService.*`), conservando la implementación real de `guardarSesionUsuario` para verificar la escritura efectiva de `authToken` en `localStorage`.
2. **Mock de `globalThis.fetch` (`vi.spyOn`):** permite simular respuestas `200 OK` y `403 Forbidden` del endpoint `/api/protected` y verificar el envío del encabezado `Authorization: Bearer <token>`.
3. **Mock de hooks (`useCarrito`, `useProductos`):** permite probar escenarios de stock límite, carrito vacío y contador de bolsa en `Navbar` y `CarritoPage` de forma controlada.

---

## 4. Pruebas Unitarias e Integración del Backend (JUnit 5 + H2)

Además de las 20 pruebas unitarias del frontend, el backend incluye pruebas automatizadas en los **5 módulos Spring Boot** sobre base de datos H2 en memoria aislada (`src/test/resources/application.properties`):

- **`ms-usuario`:** `JwtAuthTests` (login con BCrypt, generación/verificación HS256, `/api/protected` `200`/`401`/`403`, `/api/protected/admin`) + `UsuarioServiceImplTest`.
- **`gateway`:** `JwtAuthFilterTest` (bloqueo de rutas protegidas sin token `401`, rechazo de rol `CLIENTE` en rutas `ADMIN` `403`, acceso autorizado `200`, rutas públicas operativas).
- **`ms-pedido`:** `PedidoServiceImplTest` (creación con `pagoInmediato`, transiciones de estado, cancelación, reembolso total y reembolso parcial por ítem).
- **`ms-producto`:** `ProductoServiceImplTest` (CRUD, control de stock y retiro/reactivación lógica).
- **`ms-carrito`:** `CarritoServiceImplTest` (gestión de ítems, subtotales y vaciado).

```bash
cd Tienda_De_Ropa-ms-alvaro/ms-alvaro
(cd usuario && ./mvnw test)
(cd gateway && ./mvnw test)
(cd producto/producto && ./mvnw test)
(cd pedido/pedido && ./mvnw test)
(cd carrito/carrito && ./mvnw test)
```

---

## 5. Análisis de Cobertura y Resultados

Al ejecutar `npm run test:coverage` dentro de `tienda_ropa_react`:
- Vitest genera métricas de **Statements, Branches, Functions y Lines** usando el motor **V8** y crea el reporte interactivo HTML en `tienda_ropa_react/coverage/index.html`.
- Las áreas críticas del negocio —**autenticación JWT, rutas protegidas, restricciones por rol, validaciones de formularios, control de stock en carrito, ciclo de vida de pedidos, componentes reutilizables (`ProductCard`, `Navbar`) y manejo de errores (`ErrorBoundary`)**— quedan verificadas tanto en casos positivos como negativos.
- Para la demostración en la Sprint Review / Examen Transversal, basta abrir `coverage/index.html` en el navegador para mostrar línea por línea qué flujos están cubiertos y demostrar un fallo controlado editando temporalmente una aserción en `npm run test:watch`.
