import { useEffect } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import Nosotros from './pages/Nosotros';
import ProductoList from './pages/ProductoList';
import ProductoDetalle from './pages/ProductoDetalle';
import CarritoPage from './pages/CarritoPage';
import CheckoutPage from './pages/CheckoutPage';
import LoginPage from './pages/LoginPage';
import RegistroPage from './pages/RegistroPage';
import FavoritosPage from './pages/FavoritosPage';
import MisComprasPage from './pages/MisComprasPage';
import AdminPage from './pages/AdminPage';
import ProtectedRoutes from './utils/ProtectedRoutes';
import { obtenerAuthToken } from './services/api.config';
import UsuarioService, {
  guardarSesionUsuario
} from './services/usuario.service';

const App = () => {
  const location = useLocation();
  // En el panel admin ocultamos el navbar y footer publicos igual que en el proyecto original
  const esRutaAdmin = location.pathname.startsWith('/admin');

  // Al cambiar de ruta en la SPA, volvemos al inicio superior de la pantalla
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  // Revalidación silenciosa del JWT al recargar la aplicación (persistencia segura de sesión)
  useEffect(() => {
    const token = obtenerAuthToken();
    if (!token) return;
    let cancelado = false;

    const sincronizarSesion = async () => {
      try {
        const respuesta = await UsuarioService.verificarToken(false);
        if (!cancelado && respuesta.valid && respuesta.usuario) {
          guardarSesionUsuario(respuesta.usuario, token);
        }
      } catch {
        // Si el token expiró (401), el interceptor Axios limpia la sesión automáticamente.
        // Si el backend no responde temporalmente, conservamos el estado sin interrumpir la vista.
      }
    };

    void sincronizarSesion();
    return () => {
      cancelado = true;
    };
  }, []);

  return (
    <div className="d-flex flex-column min-vh-100">
      {!esRutaAdmin && <Navbar />}

      <div className="flex-grow-1 d-flex flex-column">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/nosotros" element={<Nosotros />} />
          <Route path="/productos" element={<ProductoList />} />
          <Route path="/productos/:id" element={<ProductoDetalle />} />
          <Route path="/carrito" element={<CarritoPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/registro" element={<RegistroPage />} />
          <Route path="/mis-compras" element={<MisComprasPage />} />
          <Route element={<ProtectedRoutes />}>
            <Route path="/favoritos" element={<FavoritosPage />} />
          </Route>
          <Route element={<ProtectedRoutes requireAdmin />}>
            <Route path="/admin" element={<AdminPage />} />
          </Route>
          <Route
            path="*"
            element={
              <main className="container py-5 text-center">
                <i className="bi bi-compass display-1 text-gold-deep"></i>
                <h1 className="font-editorial fw-bold mt-3">
                  Página no encontrada
                </h1>
                <p className="text-muted mb-4">
                  La ruta que buscas no existe o fue movida.
                </p>
                <div className="d-flex justify-content-center gap-2">
                  <Link to="/" className="btn btn-fashion rounded-pill px-4">
                    Volver al inicio
                  </Link>
                  <Link
                    to="/productos"
                    className="btn btn-outline-dark rounded-pill px-4"
                  >
                    Ir al catálogo
                  </Link>
                </div>
              </main>
            }
          />
        </Routes>
      </div>

      {!esRutaAdmin && <Footer />}
    </div>
  );
};

export default App;
