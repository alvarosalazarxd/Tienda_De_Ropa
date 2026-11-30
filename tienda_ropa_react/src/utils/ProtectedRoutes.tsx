import { useEffect, useState } from 'react';
import { Link, Outlet, useNavigate } from 'react-router';
import { SpinnerPantalla } from '../components/LoadingState';
import { API_GATEWAY_URL, AUTH_TOKEN_KEY } from '../services/api.config';
import {
  cerrarSesionUsuario,
  guardarSesionUsuario,
  Usuario
} from '../services/usuario.service';

interface ProtectedRoutesProps {
  requireAdmin?: boolean;
}

type EstadoVerificacion = 'verificando' | 'autorizado' | 'sin_permiso' | 'denegado';

/**
 * Componente de rutas protegidas con verificación JWT en servidor (GET /api/protected),
 * basado en el patrón ProtectedRoutes + localStorage('authToken') + Authorization Bearer.
 */
const ProtectedRoutes = ({ requireAdmin = false }: ProtectedRoutesProps) => {
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  const navigate = useNavigate();
  const [estado, setEstado] = useState<EstadoVerificacion>(
    token ? 'verificando' : 'denegado'
  );

  useEffect(() => {
    let cancelado = false;

    const verifyToken = async () => {
      if (!token) {
        cerrarSesionUsuario();
        if (!cancelado) {
          setEstado('denegado');
          navigate('/login', { replace: true });
        }
        return;
      }

      const endpoint = requireAdmin
        ? `${API_GATEWAY_URL}/protected/admin`
        : `${API_GATEWAY_URL}/protected`;

      try {
        const response = await fetch(endpoint, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        if (cancelado) return;

        if (response.ok) {
          const data = (await response.json()) as {
            valid?: boolean;
            usuario?: Usuario;
          };
          if (data.usuario) {
            guardarSesionUsuario(data.usuario, token);
          }
          setEstado('autorizado');
          return;
        }

        if (response.status === 403 && requireAdmin) {
          // Usuario autenticado como CLIENTE intentando entrar al Panel Admin
          setEstado('sin_permiso');
          return;
        }

        // Token inválido, expirado o manipulado -> limpiar sesión y redirigir a login
        cerrarSesionUsuario();
        setEstado('denegado');
        navigate('/login', { replace: true });
      } catch (error) {
        console.error('Token verification failed:', error);
        if (!cancelado) {
          cerrarSesionUsuario();
          setEstado('denegado');
          navigate('/login', { replace: true });
        }
      }
    };

    void verifyToken();

    return () => {
      cancelado = true;
    };
  }, [token, navigate, requireAdmin]);

  if (estado === 'verificando') {
    return (
      <main className="container py-5">
        <SpinnerPantalla
          mensaje="Verificando sesión JWT..."
          subtitulo="Validando credenciales y permisos con el servidor."
          alturaMinima="55vh"
        />
      </main>
    );
  }

  if (estado === 'sin_permiso') {
    return (
      <div className="container py-5 text-center" style={{ maxWidth: '520px' }}>
        <div className="card shadow-sm border-0 p-4 mt-4">
          <i className="bi bi-shield-lock-fill text-danger display-4 mb-3"></i>
          <h3 className="fw-bold">Acceso restringido</h3>
          <p className="text-muted">
            Debes iniciar sesión con una cuenta de administrador para entrar al
            panel de gestión.
          </p>
          <div className="d-flex justify-content-center gap-2 mt-2">
            <Link to="/login" className="btn btn-gold fw-bold px-4">
              Iniciar Sesión
            </Link>
            <Link to="/" className="btn btn-outline-dark px-4">
              Volver a la tienda
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return estado === 'autorizado' ? <Outlet /> : null;
};

export default ProtectedRoutes;
