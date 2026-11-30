# Microservicios Spring Boot + API Gateway — Tienda de Ropa Moda & Estilo

Proyecto backend dividido en un **API Gateway con seguridad JWT** y **4 microservicios independientes** en Spring Boot 4 conectados a **MySQL (XAMPP)** y consumidos desde el frontend en React (`../tienda_ropa_react`).

## Puertos, Bases de Datos y Swagger UI

| Servicio | Carpeta | Puerto | Base de Datos MySQL | Endpoint / Swagger |
| :--- | :--- | :---: | :--- | :--- |
| **API Gateway** | `ms-alvaro/gateway` | `8080` | — | `http://localhost:8080/api/gateway/estado` |
| **Usuario + JWT** | `ms-alvaro/usuario` | `8081` | `db_usuario` | `http://localhost:8081/swagger-ui.html` |
| **Pedido** | `ms-alvaro/pedido/pedido` | `8083` | `db_pedido` | `http://localhost:8083/swagger-ui.html` |
| **Carrito** | `ms-alvaro/carrito/carrito` | `8084` | `db_carrito` | `http://localhost:8084/swagger-ui.html` |
| **Producto** | `ms-alvaro/producto/producto` | `8085` | `db_producto` | `http://localhost:8085/swagger-ui.html` |

## Endpoints de Autenticación JWT

- `POST http://localhost:8080/api/login` — Valida credenciales con **BCrypt** y retorna `{ token, usuario }`.
- `POST http://localhost:8080/api/usuarios/registro` — Registra nuevos clientes con contraseña encriptada.
- `GET http://localhost:8080/api/protected` — Valida `Authorization: Bearer <token>` (retorna `200`, `401` o `403`).
- `GET http://localhost:8080/api/protected/admin` — Valida token activo con rol `ADMIN`.

> **Variable de entorno:** configura `JWT_SECRET` (ver `ms-alvaro/.env.example`) con el mismo valor en `usuario` y `gateway` para entornos de producción.

## Cómo iniciar el Backend en VS Code

1. Asegúrate de tener **MySQL** encendido en **XAMPP** (puerto `3306`).
2. En la barra izquierda de VS Code, abre **Ejecutar y depurar** (`Ctrl + Shift + D`).
3. Selecciona **"Iniciar Gateway y los 4 Microservicios"** y presiona **Play (`▷`)**.
   - *Alternativa:* Presiona `Ctrl + P`, escribe `Application` y ejecuta `GatewayApplication`, `UsuarioApplication`, `ProductoApplication`, `CarritoApplication` y `PedidoApplication`.

## Ejecutar Pruebas Unitarias (JUnit 5 + H2)

Cada módulo cuenta con base de datos H2 aislada en `src/test/resources/application.properties` (no modifica tus datos de MySQL):

```bash
cd ms-alvaro
(cd usuario && ./mvnw test)
(cd gateway && ./mvnw test)
(cd producto/producto && ./mvnw test)
(cd pedido/pedido && ./mvnw test)
(cd carrito/carrito && ./mvnw test)
```

## Pruebas en Postman

Importa la colección [`../docs/ModaEstilo_Postman_Collection.json`](../docs/ModaEstilo_Postman_Collection.json) para probar todos los endpoints CRUD, autenticación JWT y reembolsos.
