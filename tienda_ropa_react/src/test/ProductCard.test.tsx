import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import ProductCard from '../components/ProductCard';
import { Producto } from '../services/producto.service';

const productoBase: Producto = {
  id: 10,
  nombre: 'Polerón Urbano Oversize',
  descripcion: 'Algodón franela premium corte relajado',
  precio: 29990,
  categoria: 'URBANO',
  stock: 12,
  stockMinimo: 4,
  activo: true
};

describe('ProductCard (componente reutilizable con props tipadas)', () => {
  it('renderiza nombre, categoría, precio CLP, descripción y enlace al detalle', () => {
    render(
      <MemoryRouter>
        <ProductCard producto={productoBase} />
      </MemoryRouter>
    );

    expect(screen.getByText('Polerón Urbano Oversize')).toBeInTheDocument();
    expect(screen.getByText('Estilo Urbano')).toBeInTheDocument();
    expect(
      screen.getByText('Algodón franela premium corte relajado')
    ).toBeInTheDocument();
    expect(screen.getByText(/29\.990/)).toBeInTheDocument();

    const enlaceDetalle = screen.getByRole('link', { name: 'Ver prenda' });
    expect(enlaceDetalle).toHaveAttribute('href', '/productos/10');
  });

  it('muestra alerta de últimas unidades cuando el stock es igual o menor al mínimo', () => {
    render(
      <MemoryRouter>
        <ProductCard producto={{ ...productoBase, stock: 3, stockMinimo: 5 }} />
      </MemoryRouter>
    );

    expect(screen.getByText('Últimas 3 u.')).toBeInTheDocument();
    expect(screen.queryByText('Agotado')).not.toBeInTheDocument();
  });

  it('muestra insignia Agotado sin stock y oculta descripción cuando mostrarDescripcion es false', () => {
    render(
      <MemoryRouter>
        <ProductCard
          producto={{ ...productoBase, stock: 0 }}
          textoBoton="Revisar"
          mostrarDescripcion={false}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('Agotado')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Revisar' })).toBeInTheDocument();
    expect(
      screen.queryByText('Algodón franela premium corte relajado')
    ).not.toBeInTheDocument();
  });
});
