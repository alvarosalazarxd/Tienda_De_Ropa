package ms_usuario.usuario.security;

import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.MACSigner;
import com.nimbusds.jose.crypto.MACVerifier;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.text.ParseException;
import java.util.Date;
import ms_usuario.usuario.model.Usuario;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class JwtService {

    private final byte[] secretBytes;
    private final long expirationMs;

    public JwtService(
            @Value("${jwt.secret:moda-estilo-jwt-secret-key-2026-hs256-seguro}") String secret,
            @Value("${jwt.expiration-ms:3600000}") long expirationMs) {
        this.secretBytes = normalizarClaveHS256(secret);
        this.expirationMs = expirationMs > 0 ? expirationMs : 3600000L;
    }

    /**
     * Genera un JWT firmado con HS256 (mismo algoritmo y expiración de 1h que el flujo de referencia).
     */
    public String generarToken(Usuario usuario) {
        if (usuario == null || usuario.getId() == null || usuario.getEmail() == null) {
            throw new IllegalArgumentException("Datos de usuario incompletos para generar JWT.");
        }

        Date ahora = new Date();
        Date expiracion = new Date(ahora.getTime() + expirationMs);

        JWTClaimsSet claims = new JWTClaimsSet.Builder()
                .subject(usuario.getEmail())
                .claim("id", usuario.getId())
                .claim("nombre", usuario.getNombre())
                .claim("email", usuario.getEmail())
                .claim("rol", usuario.getRol() != null ? usuario.getRol().name() : "CLIENTE")
                .issueTime(ahora)
                .expirationTime(expiracion)
                .build();

        try {
            SignedJWT signedJWT = new SignedJWT(new JWSHeader(JWSAlgorithm.HS256), claims);
            signedJWT.sign(new MACSigner(secretBytes));
            return signedJWT.serialize();
        } catch (JOSEException e) {
            throw new IllegalStateException("No fue posible firmar el token JWT.", e);
        }
    }

    /**
     * Verifica firma HS256 y expiración del token JWT.
     */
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

    public String extraerTokenBearer(String authorizationHeader) {
        if (authorizationHeader == null || authorizationHeader.isBlank()) {
            return null;
        }
        String[] partes = authorizationHeader.trim().split("\\s+");
        if (partes.length == 2 && "Bearer".equalsIgnoreCase(partes[0]) && !partes[1].isBlank()) {
            return partes[1];
        }
        return null;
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
