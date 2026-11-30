import { Link } from 'react-router';
import {
  formatearPrecioCLP,
  obtenerImagenProducto,
  obtenerNombreCategoria,
  Producto
} from '../services/producto.service';

export interface ProductCardProps {
  producto: Producto;
  textoBoton?: string;
  mostrarDescripcion?: boolean;
}

/**
 * Tarjeta reutilizable de prenda con props tipadas en TypeScript (Sprint 6 / IE2.1.2).
 */
const ProductCard = ({
  producto,
  textoBoton = 'Ver prenda',
  mostrarDescripcion = true
}: ProductCardProps) => {
  const agotado = producto.stock <= 0;
  const bajoStock =
    producto.stock > 0 && producto.stock <= producto.stockMinimo;

  return (
    <article className="card producto-card shadow-sm w-100">
      <div className="producto-imagen-container">
        {agotado && (
          <span className="badge bg-danger position-absolute top-0 start-0 m-3 z-1 px-2 py-1 rounded-pill">
            Agotado
          </span>
        )}
        {bajoStock && (
          <span className="badge bg-dark text-gold border border-gold position-absolute top-0 start-0 m-3 z-1 px-2 py-1 rounded-pill">
            Últimas {producto.stock} u.
          </span>
        )}
        <Link to={`/productos/${producto.id}`}>
          <img
            src={obtenerImagenProducto(producto)}
            alt={producto.nombre}
          />
        </Link>
      </div>

      <div className="card-body d-flex flex-column p-3">
        <span className="badge-categoria-pill align-self-start mb-2">
          {obtenerNombreCategoria(producto.categoria)}
        </span>
        <h5 className="fw-bold fs-6 mb-1">
          <Link
            to={`/productos/${producto.id}`}
            className="text-dark text-decoration-none hover-link"
          >
            {producto.nombre}
          </Link>
        </h5>
        {mostrarDescripcion && (
          <p className="text-muted small flex-grow-1 mb-3">
            {producto.descripcion}
          </p>
        )}
        <div className="d-flex justify-content-between align-items-center pt-2 mt-auto border-top border-light-subtle">
          <span className="precio-producto">
            {formatearPrecioCLP(producto.precio)}
          </span>
          <Link
            to={`/productos/${producto.id}`}
            className="btn btn-sm btn-fashion rounded-pill px-3"
          >
            {textoBoton}
          </Link>
        </div>
      </div>
    </article>
  );
};

export default ProductCard;
