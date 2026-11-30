package ms_usuario.usuario.controller;

import com.nimbusds.jwt.JWTClaimsSet;
import java.util.LinkedHashMap;
import java.util.Map;
import ms_usuario.usuario.model.Usuario;
import ms_usuario.usuario.security.JwtService;
import ms_usuario.usuario.service.UsuarioService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class AuthController {

    private final UsuarioService usuarioService;
    private final JwtService jwtService;

    public AuthController(UsuarioService usuarioService, JwtService jwtService) {
        this.usuarioService = usuarioService;
        this.jwtService = jwtService;
    }

    public record LoginRequest(String email, String username, String password) {
        public String identificador() {
            if (email != null && !email.isBlank()) {
                return email;
            }
            return username;
        }
    }

    /**
     * Endpoint de inicio de sesión que valida credenciales en servidor con BCrypt
     * y emite un token JWT HS256 (mismo patrón POST /api/login del flujo del profe).
     */
    @PostMapping({"/api/login", "/api/auth/login", "/api/usuarios/login"})
    public ResponseEntity<Map<String, Object>> login(@RequestBody LoginRequest request) {
        if (request == null) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Credenciales requeridas.",
                    "mensaje", "Ingresa tu correo y contraseña."
            ));
        }

        Usuario usuario = usuarioService.autenticar(request.identificador(), request.password());
        String token = jwtService.generarToken(usuario);

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("token", token);
        body.put("usuario", usuario);
        body.put("message", "Inicio de sesión exitoso.");
        return ResponseEntity.ok(body);
    }

    /**
     * Registro de usuario devolviendo token JWT inmediato.
     */
    @PostMapping({"/api/auth/registro", "/api/usuarios/registro"})
    public ResponseEntity<Map<String, Object>> registro(@RequestBody Usuario usuario) {
        Usuario creado = usuarioService.guardar(usuario);
        String token = jwtService.generarToken(creado);

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("token", token);
        body.put("usuario", creado);
        body.put("message", "Cuenta creada con éxito.");
        return ResponseEntity.status(HttpStatus.CREATED).body(body);
    }

    /**
     * Endpoint GET /api/protected (verificación de token JWT usado por ProtectedRoutes.tsx).
     * Devuelve 403 si no viene token, 401 si es inválido/expirado y 200 si es válido.
     */
    @GetMapping({"/api/protected", "/api/auth/protected", "/api/usuarios/protected"})
    public ResponseEntity<Map<String, Object>> verificarRutaProtegida(
            @RequestHeader(value = "Authorization", required = false) String authorizationHeader) {
        return validarYResponder(authorizationHeader, false);
    }

    /**
     * Endpoint protegido exclusivo para administradores (usado por ProtectedRoutes en /admin).
     */
    @GetMapping({"/api/protected/admin", "/api/auth/protected/admin", "/api/usuarios/protected/admin"})
    public ResponseEntity<Map<String, Object>> verificarRutaAdmin(
            @RequestHeader(value = "Authorization", required = false) String authorizationHeader) {
        return validarYResponder(authorizationHeader, true);
    }

    private ResponseEntity<Map<String, Object>> validarYResponder(
            String authorizationHeader,
            boolean requiereAdmin) {

        String token = jwtService.extraerTokenBearer(authorizationHeader);
        if (token == null) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
                    "valid", false,
                    "message", "No token provided.",
                    "mensaje", "No se proporcionó token de autenticación."
            ));
        }

        final JWTClaimsSet claims;
        try {
            claims = jwtService.verificarToken(token);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
                    "valid", false,
                    "message", "Invalid or expired token.",
                    "mensaje", "Token inválido o expirado. Inicia sesión nuevamente."
            ));
        }

        String email = claims.getSubject();
        Usuario usuario = usuarioService.obtenerPorEmail(email).orElse(null);
        if (usuario == null || !usuario.estaActivo()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
                    "valid", false,
                    "message", "Invalid or disabled user session.",
                    "mensaje", "Tu cuenta está deshabilitada o ya no es válida."
            ));
        }

        if (requiereAdmin && !usuario.esAdministrador()) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
                    "valid", false,
                    "message", "Admin role required.",
                    "mensaje", "Acceso restringido solo para administradores."
            ));
        }

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("valid", true);
        body.put("message", "This is a protected route");
        body.put("usuario", usuario);
        return ResponseEntity.ok(body);
    }
}
