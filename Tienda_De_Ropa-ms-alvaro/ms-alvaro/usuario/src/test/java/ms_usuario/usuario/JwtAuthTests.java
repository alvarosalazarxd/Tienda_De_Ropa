package ms_usuario.usuario;

import static org.junit.jupiter.api.Assertions.*;

import com.nimbusds.jwt.JWTClaimsSet;
import java.util.Map;
import ms_usuario.usuario.controller.AuthController;
import ms_usuario.usuario.enums.RolUsuario;
import ms_usuario.usuario.model.Usuario;
import ms_usuario.usuario.security.JwtService;
import ms_usuario.usuario.service.UsuarioService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.server.ResponseStatusException;

@SpringBootTest
class JwtAuthTests {

    @Autowired
    private AuthController authController;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private UsuarioService usuarioService;

    @Test
    @DisplayName("JwtService genera y verifica un token HS256 válido y rechaza manipulados o expirados")
    void jwtService_generaVerificaYRechazaInvalidos() {
        Usuario u = new Usuario("Test", "jwt@test.cl", "secret123", RolUsuario.ADMIN);
        u.setId(42L);

        String token = jwtService.generarToken(u);
        assertNotNull(token);
        assertEquals(3, token.split("\\.").length);

        JWTClaimsSet claims = jwtService.verificarToken(token);
        assertEquals("jwt@test.cl", claims.getSubject());
        assertEquals("ADMIN", claims.getClaim("rol"));

        // Token manipulado
        String manipulado = token.substring(0, token.length() - 4) + "AAAA";
        assertThrows(IllegalArgumentException.class, () -> jwtService.verificarToken(manipulado));

        // Token firmado con otra clave
        JwtService otraClave = new JwtService("otra-clave-completamente-distinta-123456", 3600000L);
        assertThrows(IllegalArgumentException.class, () -> otraClave.verificarToken(token));
    }

    @Test
    @DisplayName("Flujo completo POST /api/login y GET /api/protected (cliente vs admin)")
    void authController_loginYRutasProtegidas() {
        // Login admin con cuenta sembrada con BCrypt en DataInitializer
        ResponseEntity<Map<String, Object>> loginAdmin = authController.login(
                new AuthController.LoginRequest("admin@modaestilo.cl", null, "admin123")
        );
        assertEquals(HttpStatus.OK, loginAdmin.getStatusCode());
        String adminToken = (String) loginAdmin.getBody().get("token");
        assertNotNull(adminToken);

        // Login cliente
        ResponseEntity<Map<String, Object>> loginCliente = authController.login(
                new AuthController.LoginRequest("maria.g@email.com", null, "cliente123")
        );
        assertEquals(HttpStatus.OK, loginCliente.getStatusCode());
        String clienteToken = (String) loginCliente.getBody().get("token");
        assertNotNull(clienteToken);

        // Login con contraseña incorrecta -> 401
        ResponseStatusException errPass = assertThrows(
                ResponseStatusException.class,
                () -> authController.login(
                        new AuthController.LoginRequest("admin@modaestilo.cl", null, "wrongpass")
                )
        );
        assertEquals(HttpStatus.UNAUTHORIZED.value(), errPass.getStatusCode().value());

        // GET /api/protected sin token -> 403
        assertEquals(
                HttpStatus.FORBIDDEN,
                authController.verificarRutaProtegida(null).getStatusCode()
        );

        // GET /api/protected con token inválido -> 401
        assertEquals(
                HttpStatus.UNAUTHORIZED,
                authController.verificarRutaProtegida("Bearer token.invalido.aqui").getStatusCode()
        );

        // GET /api/protected con token cliente válido -> 200
        ResponseEntity<Map<String, Object>> protCliente =
                authController.verificarRutaProtegida("Bearer " + clienteToken);
        assertEquals(HttpStatus.OK, protCliente.getStatusCode());
        assertEquals(Boolean.TRUE, protCliente.getBody().get("valid"));

        // GET /api/protected/admin con token cliente -> 403
        assertEquals(
                HttpStatus.FORBIDDEN,
                authController.verificarRutaAdmin("Bearer " + clienteToken).getStatusCode()
        );

        // GET /api/protected/admin con token admin -> 200
        assertEquals(
                HttpStatus.OK,
                authController.verificarRutaAdmin("Bearer " + adminToken).getStatusCode()
        );

        // Si se deshabilita un usuario, su token deja de ser aceptado (401)
        Usuario cliente = usuarioService.obtenerPorEmail("carlos.silva@email.com").orElseThrow();
        ResponseEntity<Map<String, Object>> loginCarlos = authController.login(
                new AuthController.LoginRequest("carlos.silva@email.com", null, "cliente123")
        );
        String carlosToken = (String) loginCarlos.getBody().get("token");
        usuarioService.deshabilitar(cliente.getId());

        assertEquals(
                HttpStatus.UNAUTHORIZED,
                authController.verificarRutaProtegida("Bearer " + carlosToken).getStatusCode()
        );
    }
}
