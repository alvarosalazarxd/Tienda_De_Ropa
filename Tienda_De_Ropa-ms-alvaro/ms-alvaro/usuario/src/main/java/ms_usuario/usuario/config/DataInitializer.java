package ms_usuario.usuario.config;

import java.util.List;
import ms_usuario.usuario.enums.RolUsuario;
import ms_usuario.usuario.model.Usuario;
import ms_usuario.usuario.repository.UsuarioRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

@Configuration
public class DataInitializer {

    @Bean
    public CommandLineRunner cargarUsuariosIniciales(UsuarioRepository usuarioRepository) {
        return args -> {
            BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

            // Creamos la cuenta de administrador por defecto si no existe todavia
            if (usuarioRepository.findByEmail("admin@modaestilo.cl").isEmpty()) {
                usuarioRepository.save(new Usuario(
                        "Juan Pérez",
                        "admin@modaestilo.cl",
                        encoder.encode("admin123"),
                        RolUsuario.ADMIN
                ));
            }
            if (usuarioRepository.count() <= 1) {
                if (usuarioRepository.findByEmail("maria.g@email.com").isEmpty()) {
                    usuarioRepository.save(new Usuario(
                            "María González",
                            "maria.g@email.com",
                            encoder.encode("cliente123"),
                            RolUsuario.CLIENTE
                    ));
                }
                if (usuarioRepository.findByEmail("carlos.silva@email.com").isEmpty()) {
                    usuarioRepository.save(new Usuario(
                            "Carlos Silva",
                            "carlos.silva@email.com",
                            encoder.encode("cliente123"),
                            RolUsuario.CLIENTE
                    ));
                }
            }

            // Migramos automáticamente contraseñas antiguas en texto plano a BCrypt
            List<Usuario> todos = usuarioRepository.findAll();
            for (Usuario u : todos) {
                String pass = u.getPassword();
                if (pass != null
                        && !pass.isBlank()
                        && !pass.startsWith("$2a$")
                        && !pass.startsWith("$2b$")
                        && !pass.startsWith("$2y$")) {
                    u.setPassword(encoder.encode(pass));
                    usuarioRepository.save(u);
                }
            }
        };
    }
}
