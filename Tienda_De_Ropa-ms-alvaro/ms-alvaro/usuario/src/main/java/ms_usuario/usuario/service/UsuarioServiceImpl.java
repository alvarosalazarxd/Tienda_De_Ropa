
package ms_usuario.usuario.service;

import ms_usuario.usuario.model.Usuario;
import ms_usuario.usuario.client.ProductoClient;
import ms_usuario.usuario.enums.RolUsuario;
import ms_usuario.usuario.repository.UsuarioRepository;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Set;
import java.util.Optional;

@Service
public class UsuarioServiceImpl implements UsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final ProductoClient productoClient;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public UsuarioServiceImpl(
            UsuarioRepository usuarioRepository,
            ProductoClient productoClient) {

        this.usuarioRepository = usuarioRepository;
        this.productoClient = productoClient;
    }

    // =========================
    // CONSULTAS
    // =========================

    @Override
    public List<Usuario> obtenerTodos() {
        return usuarioRepository.findAll();
    }

    @Override
    public Optional<Usuario> obtenerPorId(Long id) {
        return usuarioRepository.findById(id);
    }

    @Override
    public Optional<Usuario> obtenerPorEmail(String email) {
        return usuarioRepository.findByEmail(email);
    }

    // =========================
    // AUTENTICAR USUARIO (SERVIDOR)
    // =========================

    @Override
    @Transactional
    public Usuario autenticar(String identificador, String rawPassword) {
        if (identificador == null || identificador.isBlank() || rawPassword == null || rawPassword.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Ingresa tu correo y contraseña.");
        }

        String correoNormalizado = identificador.trim().toLowerCase();
        Usuario usuario = usuarioRepository.findByEmail(correoNormalizado)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Correo o contraseña incorrectos."));

        String passwordGuardada = usuario.getPassword();
        boolean coincide;
        if (esHashBcrypt(passwordGuardada)) {
            coincide = passwordEncoder.matches(rawPassword, passwordGuardada);
        } else {
            coincide = passwordGuardada != null && passwordGuardada.equals(rawPassword);
            if (coincide) {
                // Migramos automáticamente contraseñas antiguas en texto plano a BCrypt
                usuario.setPassword(passwordEncoder.encode(rawPassword));
                usuarioRepository.save(usuario);
            }
        }

        if (!coincide) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Correo o contraseña incorrectos.");
        }

        if (!usuario.estaActivo()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Tu cuenta se encuentra deshabilitada. Contacta al administrador.");
        }

        return usuario;
    }

    // =========================
    // CREAR USUARIO
    // =========================

    @Override
    @Transactional
    public Usuario guardar(Usuario usuario) {

        if (usuario == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Los datos del usuario son obligatorios.");
        }

        if (usuario.getNombre() == null || usuario.getNombre().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "El nombre del usuario es obligatorio.");
        }

        if (usuario.getEmail() == null || usuario.getEmail().isBlank() || !usuario.getEmail().contains("@")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Debe ingresar un correo electrónico válido.");
        }

        if (usuario.getPassword() == null || usuario.getPassword().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "La contraseña es obligatoria.");
        }

        String emailNormalizado = usuario.getEmail().trim().toLowerCase();
        if (usuarioRepository.findByEmail(emailNormalizado).isPresent()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "El correo electrónico ya se encuentra registrado.");
        }

        usuario.setNombre(usuario.getNombre().trim());
        usuario.setEmail(emailNormalizado);
        usuario.setPassword(hashearSiEsNecesario(usuario.getPassword()));

        // No permitir asignar ADMIN desde el registro.
        usuario.setRol(RolUsuario.CLIENTE);
        usuario.setActivo(true);

        // Siempre crear un registro nuevo.
        usuario.setId(null);

        return usuarioRepository.save(usuario);
    }

    // =========================
    // ACTUALIZAR USUARIO
    // =========================

    @Override
    @Transactional
    public Usuario actualizar(Long id, Usuario detallesUsuario) {

        if (detallesUsuario == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Los datos del usuario son obligatorios.");
        }

        Usuario usuario = bloquear(id);

        if (detallesUsuario.getNombre() != null && !detallesUsuario.getNombre().isBlank()) {
            usuario.setNombre(detallesUsuario.getNombre().trim());
        }
        if (detallesUsuario.getEmail() != null && !detallesUsuario.getEmail().isBlank()) {
            usuario.setEmail(detallesUsuario.getEmail().trim().toLowerCase());
        }
        if (detallesUsuario.getPassword() != null && !detallesUsuario.getPassword().isBlank()) {
            usuario.setPassword(hashearSiEsNecesario(detallesUsuario.getPassword()));
        }

        // El rol y el estado activo NO se cambian aquí.
        return usuarioRepository.save(usuario);
    }

    // =========================
    // CAMBIAR ROL
    // =========================

    @Override
    @Transactional
    public Usuario cambiarRol(Long id, RolUsuario nuevoRol) {

        if (nuevoRol == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "El rol es obligatorio.");
        }

        Usuario usuario = bloquear(id);

        if (usuario.esAdministrador() && usuario.estaActivo() && nuevoRol != RolUsuario.ADMIN) {
            long adminsActivos = usuarioRepository.countByRolAndActivoTrue(RolUsuario.ADMIN);
            if (adminsActivos <= 1) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Debe existir al menos un administrador activo en el sistema.");
            }
        }

        usuario.setRol(nuevoRol);

        return usuarioRepository.save(usuario);
    }

    // =========================
    // DESHABILITAR USUARIO
    // =========================

    @Override
    @Transactional
    public Usuario deshabilitar(Long id) {

        Usuario usuario = bloquear(id);

        if (usuario.esAdministrador() && usuario.estaActivo()) {
            long adminsActivos = usuarioRepository.countByRolAndActivoTrue(RolUsuario.ADMIN);
            if (adminsActivos <= 1) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "No se puede deshabilitar al único administrador activo del sistema.");
            }
        }

        usuario.deshabilitar();

        return usuarioRepository.save(usuario);
    }

    // =========================
    // HABILITAR USUARIO
    // =========================

    @Override
    @Transactional
    public Usuario habilitar(Long id) {

        Usuario usuario = bloquear(id);

        usuario.habilitar();

        return usuarioRepository.save(usuario);
    }

    // =========================
    // GESTIÓN DE FAVORITOS
    // =========================

    @Override
    @Transactional(readOnly = true)
    public Set<Long> obtenerFavoritos(Long id) {

        Usuario usuario = usuarioRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Usuario no encontrado con id: " + id));

        return Set.copyOf(usuario.getFavoritos());
    }

    @Override
    @Transactional
    public Set<Long> agregarFavorito(Long id, Long productoId) {

        validarProductoId(productoId);

        Usuario usuario = bloquear(id);

        validarUsuarioActivo(usuario);

        productoClient.verificarExistencia(productoId);

        usuario.agregarFavorito(productoId);

        return Set.copyOf(usuario.getFavoritos());
    }

    @Override
    @Transactional
    public Set<Long> eliminarFavorito(Long id, Long productoId) {

        validarProductoId(productoId);

        Usuario usuario = bloquear(id);

        validarUsuarioActivo(usuario);

        usuario.eliminarFavorito(productoId);

        return Set.copyOf(usuario.getFavoritos());
    }

    // =========================
    // MÉTODOS AUXILIARES
    // =========================

    private Usuario bloquear(Long id) {

        return usuarioRepository.buscarParaActualizar(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Usuario no encontrado con id: " + id));
    }

    private void validarProductoId(Long productoId) {

        if (productoId == null || productoId <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "El ID del producto debe ser positivo.");
        }
    }

    private void validarUsuarioActivo(Usuario usuario) {

        if (!usuario.estaActivo()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "El usuario está deshabilitado.");
        }
    }

    private boolean esHashBcrypt(String value) {
        return value != null
                && (value.startsWith("$2a$") || value.startsWith("$2b$") || value.startsWith("$2y$"));
    }

    private String hashearSiEsNecesario(String password) {
        return esHashBcrypt(password) ? password : passwordEncoder.encode(password);
    }
}
