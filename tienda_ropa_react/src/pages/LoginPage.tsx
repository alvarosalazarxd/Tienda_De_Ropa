import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { SpinnerBoton } from '../components/LoadingState';
import { extraerMensajeError } from '../services/api.config';
import CarritoService, {
  guardarTallaItemCarrito,
  limpiarInvitadoId,
  obtenerInvitadoIdSiExiste,
  obtenerTallaItemCarrito
} from '../services/carrito.service';
import UsuarioService, {
  guardarSesionUsuario
} from '../services/usuario.service';

const LoginPage = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [verPassword, setVerPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const correoLimpio = email.trim().toLowerCase();

    if (!correoLimpio || !password) {
      setError('Ingresa tu correo y contraseña.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      // Autenticación en servidor (POST /api/login) -> valida con BCrypt y devuelve JWT firmado
      const { token, usuario } = await UsuarioService.login(
        correoLimpio,
        password
      );

      if (!token || !usuario) {
        setError('Respuesta de autenticación inválida del servidor.');
        return;
      }

      // Guardamos el token JWT ('authToken') y la sesión verificada
      guardarSesionUsuario(usuario, token);

      // Si el usuario habia agregado prendas como invitado, las migramos a su carrito real
      const invitadoId = obtenerInvitadoIdSiExiste();
      if (invitadoId !== null && invitadoId !== usuario.id) {
        try {
          const carritoInvitado = await CarritoService.obtener(invitadoId);
          if (carritoInvitado.items.length > 0) {
            for (const item of carritoInvitado.items) {
              const tallaInvitado = obtenerTallaItemCarrito(
                invitadoId,
                item.productoId
              );
              guardarTallaItemCarrito(usuario.id, item.productoId, tallaInvitado);
              await CarritoService.agregarItem(usuario.id, {
                productoId: item.productoId,
                nombreProducto: item.nombreProducto ?? undefined,
                cantidad: item.cantidad,
                precioUnitario: item.precioUnitario
              });
            }
            await CarritoService.vaciar(invitadoId);
          }
          limpiarInvitadoId();
        } catch {
          // Si falla la migracion del carrito invitado, no bloqueamos el inicio de sesion
        }
      }

      if (usuario.rol === 'ADMIN') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/productos', { replace: true });
      }
    } catch (err) {
      console.error(err);
      setError(
        extraerMensajeError(
          err,
          'Correo o contraseña incorrectos, o el servicio de usuarios no está disponible.'
        )
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="container my-5">
      <div className="row justify-content-center">
        <div className="col-md-6 col-lg-5">
          <div className="card card-custom shadow-lg border-gold rounded-3">
            <div className="card-body p-4 p-sm-5 bg-dark text-white rounded-3">
              <h2
                className="text-center fw-bold text-uppercase mb-4"
                style={{ letterSpacing: '1px' }}
              >
                Iniciar Sesión
              </h2>

              {error && <div className="alert alert-danger py-2">{error}</div>}

              <form onSubmit={(e) => void handleSubmit(e)}>
                <div className="mb-3">
                  <label htmlFor="email" className="form-label">
                    Correo Electrónico
                  </label>
                  <div className="input-group">
                    <span className="input-group-text bg-secondary border-secondary text-light">
                      <i className="bi bi-envelope-fill"></i>
                    </span>
                    <input
                      type="email"
                      className="form-control"
                      id="email"
                      placeholder="nombre@ejemplo.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="mb-4">
                  <label htmlFor="password" className="form-label">
                    Contraseña
                  </label>
                  <div className="input-group">
                    <span className="input-group-text bg-secondary border-secondary text-light">
                      <i className="bi bi-lock-fill"></i>
                    </span>
                    <input
                      type={verPassword ? 'text' : 'password'}
                      className="form-control"
                      id="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <button
                      className="btn btn-outline-secondary"
                      type="button"
                      onClick={() => setVerPassword((prev) => !prev)}
                    >
                      <i
                        className={`bi ${
                          verPassword ? 'bi-eye-fill' : 'bi-eye-slash-fill'
                        } text-light`}
                      ></i>
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-fashion w-100 py-2 rounded-pill fw-bold"
                  disabled={loading}
                >
                  {loading ? (
                    <SpinnerBoton texto="Ingresando..." />
                  ) : (
                    'Ingresar'
                  )}
                </button>
              </form>

              <div className="mt-3 p-2 rounded bg-black bg-opacity-25 text-white-50 small text-center">
                Cuenta Admin de prueba: <strong>admin@modaestilo.cl</strong> /{' '}
                <strong>admin123</strong>
              </div>

              <div className="text-center mt-4">
                <p className="mb-0 text-white-50 small">
                  ¿No tienes una cuenta?{' '}
                  <Link
                    to="/registro"
                    className="text-gold text-decoration-none fw-bold hover-link"
                  >
                    Regístrate aquí
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};

export default LoginPage;
