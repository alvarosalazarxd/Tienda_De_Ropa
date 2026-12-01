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

## 2. Matriz de Trazabilidad: Criterios de Aceptación → Pruebas Unitarias (23 Casos)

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
| 21 | `CheckoutPage.test.tsx` | Selector dependiente `Región → Ciudad o Comuna` carga comunas dinámicas y reinicia al cambiar región | Positivo | `vi.mock` de `useCarrito` y `useProductos` |
| 22 | `CheckoutPage.test.tsx` | Campo teléfono muestra prefijo `+56`, filtra caracteres no numéricos y limita a máximo 9 dígitos | Validación / Borde | `vi.mock` de `useCarrito` y `useProductos` |
| 23 | `CheckoutPage.test.tsx` | Botón `Usar tarjeta demo` rellena correctamente tarjeta, vencimiento y CVV de demostración | Positivo | `vi.mock` de `useCarrito` y `useProductos` |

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

## 5. Análisis de Cobertura y Resultados Reales (Vitest + V8)

Resultados reales obtenidos al ejecutar `npm run test:coverage` (`Vitest v1.6.1`, `Node v20.19.0`):

- **Resultado de la suite:** **7 archivos de prueba aprobados (7/7)** · **23 pruebas aprobadas (23/23)** · **0 fallos** · Duración total `1.02s`.
- **Compilación de producción:** `npx tsc --noEmit` (**0 errores**) y `npm run build` (`vite build` completado en `488ms`, **0 errores**).

| Módulo Crítico Evaluado | % Statements | % Branches | % Functions | % Lines |
| :--- | :---: | :---: | :---: | :---: |
| `src/components/ProductCard.tsx` | **100%** | **100%** | **100%** | **100%** |
| `src/components/Navbar.tsx` | **100%** | 68.42% | **90.00%** | **100%** |
| `src/components/ErrorBoundary.tsx` | **97.14%** | 83.33% | 66.66% | **97.14%** |
| `src/pages/CarritoPage.tsx` | **92.30%** | 39.13% | 27.27% | **92.30%** |
| `src/utils/ProtectedRoutes.tsx` | **90.15%** | **90.90%** | **100%** | **90.15%** |
| `src/pages/LoginPage.tsx` | **85.85%** | 71.42% | 83.33% | **85.85%** |
| `src/pages/RegistroPage.tsx` | **83.72%** | 50.00% | 80.00% | **83.72%** |
| `src/pages/CheckoutPage.tsx` | **75.29%** | 41.66% | 25.00% | **75.29%** |
| `src/services/*` (promedio) | **53.90%** | 52.11% | 28.98% | **53.90%** |
| **Total global proyecto (todas las vistas/hooks)** | **31.72%** | **55.08%** | **38.12%** | **31.72%** |

- El reporte HTML interactivo se genera en `tienda_ropa_react/coverage/index.html`.
- Las áreas críticas del negocio —**autenticación JWT (`ProtectedRoutes` 90.15%, `LoginPage` 85.85%), registro (`RegistroPage` 83.72%), carrito (`CarritoPage` 92.30%), componentes reutilizables (`ProductCard` 100%, `Navbar` 100%) y resiliencia (`ErrorBoundary` 97.14%)**— alcanzan entre **83% y 100% de cobertura de líneas**.
- Para la demostración en la Sprint Review / Examen Transversal, basta abrir `tienda_ropa_react/coverage/index.html` en el navegador y demostrar un fallo controlado editando temporalmente una aserción en `npm run test:watch`.
