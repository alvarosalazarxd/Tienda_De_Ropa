package ms_gateway.gateway;

import static org.junit.jupiter.api.Assertions.*;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.MACSigner;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import ms_gateway.gateway.security.JwtAuthFilter;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

class JwtAuthFilterTest {

    private static final String SECRET = "moda-estilo-jwt-secret-key-2026-hs256-seguro";

    private final JwtAuthFilter filter = new JwtAuthFilter(SECRET);

    private String firmarToken(String email, String rol, long expOffsetMs) throws Exception {
        Date ahora = new Date();
        JWTClaimsSet claims = new JWTClaimsSet.Builder()
                .subject(email)
                .claim("id", 1L)
                .claim("rol", rol)
                .issueTime(ahora)
                .expirationTime(new Date(ahora.getTime() + expOffsetMs))
                .build();
        SignedJWT jwt = new SignedJWT(new JWSHeader(JWSAlgorithm.HS256), claims);
        jwt.sign(new MACSigner(SECRET.getBytes(StandardCharsets.UTF_8)));
        return jwt.serialize();
    }

    @Test
    @DisplayName("Permite rutas públicas de tienda y login sin token")
    void rutasPublicas_pasanSinToken() throws Exception {
        for (String[] req : new String[][]{
                {"GET", "/api/productos"},
                {"POST", "/api/login"},
                {"POST", "/api/pedidos"},
                {"GET", "/api/pedidos/usuario/2"},
                {"OPTIONS", "/api/productos"}
        }) {
            MockHttpServletRequest request = new MockHttpServletRequest(req[0], req[1]);
            MockHttpServletResponse response = new MockHttpServletResponse();
            MockFilterChain chain = new MockFilterChain();

            filter.doFilter(request, response, chain);
            assertEquals(200, response.getStatus(), "Falló ruta pública: " + req[0] + " " + req[1]);
            assertNotNull(chain.getRequest(), "Debe continuar el FilterChain en " + req[0] + " " + req[1]);
        }
    }

    @Test
    @DisplayName("Protege rutas de administración con JWT HS256 y rol ADMIN")
    void rutasAdmin_exigenTokenYRolAdmin() throws Exception {
        String clienteToken = firmarToken("cliente@test.cl", "CLIENTE", 3600000L);
        String adminToken = firmarToken("admin@modaestilo.cl", "ADMIN", 3600000L);
        String expiradoToken = firmarToken("admin@modaestilo.cl", "ADMIN", -60000L);

        // Sin token -> 403
        MockHttpServletRequest sinToken = new MockHttpServletRequest("PUT", "/api/pedidos/5/estado");
        MockHttpServletResponse resp403 = new MockHttpServletResponse();
        filter.doFilter(sinToken, resp403, new MockFilterChain());
        assertEquals(403, resp403.getStatus());

        // Token expirado -> 401
        MockHttpServletRequest expReq = new MockHttpServletRequest("POST", "/api/productos");
        expReq.addHeader("Authorization", "Bearer " + expiradoToken);
        MockHttpServletResponse resp401 = new MockHttpServletResponse();
        filter.doFilter(expReq, resp401, new MockFilterChain());
        assertEquals(401, resp401.getStatus());

        // Token CLIENTE en ruta ADMIN -> 403
        MockHttpServletRequest cliReq = new MockHttpServletRequest("GET", "/api/usuarios");
        cliReq.addHeader("Authorization", "Bearer " + clienteToken);
        MockHttpServletResponse respCli403 = new MockHttpServletResponse();
        filter.doFilter(cliReq, respCli403, new MockFilterChain());
        assertEquals(403, respCli403.getStatus());

        // Token ADMIN en ruta ADMIN -> pasa
        MockHttpServletRequest admReq = new MockHttpServletRequest("PUT", "/api/pedidos/5/estado");
        admReq.addHeader("Authorization", "Bearer " + adminToken);
        MockHttpServletResponse respOk = new MockHttpServletResponse();
        MockFilterChain okChain = new MockFilterChain();
        filter.doFilter(admReq, respOk, okChain);
        assertEquals(200, respOk.getStatus());
        assertNotNull(okChain.getRequest());
    }

    @Test
    @DisplayName("Rutas de favoritos exigen JWT válido de cualquier rol")
    void rutasFavoritos_exigenTokenValido() throws Exception {
        String clienteToken = firmarToken("cliente@test.cl", "CLIENTE", 3600000L);

        MockHttpServletRequest sinToken = new MockHttpServletRequest("POST", "/api/usuarios/2/favoritos/7");
        MockHttpServletResponse resp403 = new MockHttpServletResponse();
        filter.doFilter(sinToken, resp403, new MockFilterChain());
        assertEquals(403, resp403.getStatus());

        MockHttpServletRequest conToken = new MockHttpServletRequest("POST", "/api/usuarios/2/favoritos/7");
        conToken.addHeader("Authorization", "Bearer " + clienteToken);
        MockHttpServletResponse respOk = new MockHttpServletResponse();
        MockFilterChain okChain = new MockFilterChain();
        filter.doFilter(conToken, respOk, okChain);
        assertEquals(200, respOk.getStatus());
        assertNotNull(okChain.getRequest());
    }
}
