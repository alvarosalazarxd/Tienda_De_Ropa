package ms_gateway.gateway.security;

import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.crypto.MACVerifier;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.text.ParseException;
import java.util.Date;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Middleware centralizado verifyToken en el API Gateway:
 * valida tokens JWT HS256 en el encabezado Authorization: Bearer <token>
 * para todas las rutas protegidas de usuarios, productos y pedidos.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
public class JwtAuthFilter extends OncePerRequestFilter {

    public enum NivelAcceso {
        PUBLICO,
        AUTENTICADO,
        ADMIN
    }

    private final byte[] secretBytes;

    public JwtAuthFilter(
            @Value("${jwt.secret:moda-estilo-jwt-secret-key-2026-hs256-seguro}") String secret) {
        this.secretBytes = normalizarClaveHS256(secret);
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        String method = request.getMethod();
        String path = request.getRequestURI();

        NivelAcceso nivel = determinarNivelAcceso(method, path);
        if (nivel == NivelAcceso.PUBLICO) {
            filterChain.doFilter(request, response);
            return;
        }

        String token = extraerTokenBearer(request.getHeader("Authorization"));
        if (token == null) {
            escribirErrorJson(
                    response,
                    HttpStatus.FORBIDDEN,
                    "No token provided.",
                    "No se proporcionó token de autenticación."
            );
            return;
        }

        final JWTClaimsSet claims;
        try {
            claims = verificarToken(token);
        } catch (IllegalArgumentException e) {
            escribirErrorJson(
                    response,
                    HttpStatus.UNAUTHORIZED,
                    "Invalid or expired token.",
                    "Token inválido o expirado. Inicia sesión nuevamente."
            );
            return;
        }

        if (nivel == NivelAcceso.ADMIN) {
            String rol = null;
            try {
                rol = claims.getStringClaim("rol");
            } catch (ParseException ignored) {
                rol = null;
            }
            if (!"ADMIN".equalsIgnoreCase(rol)) {
                escribirErrorJson(
                        response,
                        HttpStatus.FORBIDDEN,
                        "Admin role required.",
                        "Acceso restringido solo para administradores."
                );
                return;
            }
        }

        filterChain.doFilter(request, response);
    }

    public NivelAcceso determinarNivelAcceso(String method, String rawPath) {
        if ("OPTIONS".equalsIgnoreCase(method) || rawPath == null) {
            return NivelAcceso.PUBLICO;
        }

        String path = rawPath.endsWith("/") && rawPath.length() > 1
                ? rawPath.substring(0, rawPath.length() - 1)
                : rawPath;
        String m = method.toUpperCase();

        // Gateway status & endpoints propios de autenticación/verificación en ms-usuario
        if (path.startsWith("/api/gateway")
                || path.equals("/api/login")
                || path.equals("/api/protected")
                || path.startsWith("/api/protected/")
                || path.startsWith("/api/auth/")
                || path.equals("/api/usuarios/login")
                || path.equals("/api/usuarios/registro")
                || path.equals("/api/usuarios/protected")
                || path.startsWith("/api/usuarios/protected/")) {
            return NivelAcceso.PUBLICO;
        }

        // Carrito público (soporta invitados y clientes logueados)
        if (path.startsWith("/api/carrito")) {
            return NivelAcceso.PUBLICO;
        }

        // Productos
        if (path.startsWith("/api/productos")) {
            if ("GET".equals(m)) {
                return NivelAcceso.PUBLICO;
            }
            if ("POST".equals(m)
                    && (path.endsWith("/stock/descontar") || path.endsWith("/stock/aumentar"))) {
                return NivelAcceso.PUBLICO;
            }
            // Crear, editar, eliminar, desactivar, reactivar o ajustar stock manualmente => SOLO ADMIN
            return NivelAcceso.ADMIN;
        }

        // Pedidos
        if (path.startsWith("/api/pedidos")) {
            if ("POST".equals(m) && path.equals("/api/pedidos")) {
                return NivelAcceso.PUBLICO;
            }
            if ("GET".equals(m) && path.startsWith("/api/pedidos/usuario/")) {
                return NivelAcceso.PUBLICO;
            }
            if ("PATCH".equals(m) && path.endsWith("/cancelar")) {
                return NivelAcceso.PUBLICO;
            }
            if ("GET".equals(m) && path.matches("^/api/pedidos/\\d+$")) {
                return NivelAcceso.AUTENTICADO;
            }
            // GET /api/pedidos (todos), PUT /estado, POST /reembolsar, POST /items/{id}/reembolsar => SOLO ADMIN
            return NivelAcceso.ADMIN;
        }

        // Usuarios
        if (path.startsWith("/api/usuarios")) {
            if ("POST".equals(m) && path.equals("/api/usuarios")) {
                return NivelAcceso.PUBLICO;
            }
            if ("GET".equals(m) && path.startsWith("/api/usuarios/email/")) {
                return NivelAcceso.PUBLICO;
            }
            if (path.matches("^/api/usuarios/\\d+/favoritos(/\\d+)?$")) {
                return NivelAcceso.AUTENTICADO;
            }
            if (("GET".equals(m) || "PUT".equals(m)) && path.matches("^/api/usuarios/\\d+$")) {
                return NivelAcceso.AUTENTICADO;
            }
            // GET /api/usuarios (listado completo), PATCH /rol, /deshabilitar, /habilitar => SOLO ADMIN
            return NivelAcceso.ADMIN;
        }

        return NivelAcceso.PUBLICO;
    }

    public JWTClaimsSet verificarToken(String token) {
        if (token == null || token.isBlank()) {
            throw new IllegalArgumentException("Token vacío.");
        }
        try {
            SignedJWT signedJWT = SignedJWT.parse(token.trim());
            if (!JWSAlgorithm.HS256.equals(signedJWT.getHeader().getAlgorithm())) {
                throw new IllegalArgumentException("Algoritmo JWT no permitido.");
            }
            MACVerifier verifier = new MACVerifier(secretBytes);
            if (!signedJWT.verify(verifier)) {
                throw new IllegalArgumentException("Firma JWT inválida.");
            }
            JWTClaimsSet claims = signedJWT.getJWTClaimsSet();
            Date exp = claims.getExpirationTime();
            if (exp == null || exp.before(new Date())) {
                throw new IllegalArgumentException("Token JWT expirado.");
            }
            return claims;
        } catch (ParseException | JOSEException e) {
            throw new IllegalArgumentException("Token JWT inválido o malformado.", e);
        }
    }

    private String extraerTokenBearer(String authorizationHeader) {
        if (authorizationHeader == null || authorizationHeader.isBlank()) {
            return null;
        }
        String[] partes = authorizationHeader.trim().split("\\s+");
        if (partes.length == 2 && "Bearer".equalsIgnoreCase(partes[0]) && !partes[1].isBlank()) {
            return partes[1];
        }
        return null;
    }

    private void escribirErrorJson(
            HttpServletResponse response,
            HttpStatus status,
            String message,
            String mensaje) throws IOException {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        String body = "{\"message\":\"" + escaparJson(message)
                + "\",\"mensaje\":\"" + escaparJson(mensaje) + "\"}";
        response.getWriter().write(body);
    }

    private String escaparJson(String texto) {
        return texto == null ? "" : texto.replace("\\", "\\\\").replace("\"", "\\\"");
    }

    private static byte[] normalizarClaveHS256(String secret) {
        byte[] raw = (secret != null ? secret : "moda-estilo-jwt-secret-key-2026-hs256-seguro")
                .getBytes(StandardCharsets.UTF_8);
        if (raw.length >= 32) {
            return raw;
        }
        try {
            return MessageDigest.getInstance("SHA-256").digest(raw);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 no disponible.", e);
        }
    }
}
