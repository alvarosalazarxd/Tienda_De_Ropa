import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CheckoutPage from '../pages/CheckoutPage';
import { Producto } from '../services/producto.service';

const productosMock: Producto[] = [
  {
    id: 1,
    nombre: 'Polerón Oversize',
    descripcion: 'Algodón premium',
    precio: 29990,
    categoria: 'URBANO',
    stock: 10,
    stockMinimo: 2,
    activo: true
  }
];

vi.mock('../hooks/useCarrito', () => ({
  default: () => ({
    carrito: {
      id: 1,
      usuarioId: 5,
      total: 29990,
      items: [
        {
          id: 10,
          productoId: 1,
          nombreProducto: 'Polerón Oversize',
          cantidad: 1,
          precioUnitario: 29990,
          subtotal: 29990
        }
      ]
    },
    loading: false,
    error: null,
    totalUnidades: 1,
    recargar: vi.fn(),
    agregarAlCarrito: vi.fn(),
    obtenerCantidadEnCarrito: vi.fn(() => 1),
    cambiarCantidad: vi.fn(),
    quitarItem: vi.fn(),
    vaciar: vi.fn()
  })
}));

vi.mock('../hooks/useProductos', () => ({
  default: () => ({
    productos: productosMock,
    loading: false,
    error: null,
    recargar: vi.fn()
  })
}));

describe('CheckoutPage (select dependiente Región → Comuna/Ciudad y teléfono +56)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('habilita Ciudad o Comuna según la región elegida y reinicia al cambiar de región', () => {
    render(
      <MemoryRouter>
        <CheckoutPage />
      </MemoryRouter>
    );

    const selectRegion = screen.getByLabelText('Región') as HTMLSelectElement;
    const selectComuna = screen.getByLabelText(
      'Ciudad o Comuna'
    ) as HTMLSelectElement;

    expect(selectComuna).toBeDisabled();

    fireEvent.change(selectRegion, { target: { value: 'Biobío' } });
    expect(selectComuna).not.toBeDisabled();
    expect(
      screen.getByRole('option', { name: 'Concepción' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('option', { name: 'Talcahuano' })
    ).toBeInTheDocument();

    fireEvent.change(selectComuna, { target: { value: 'Concepción' } });
    expect(selectComuna.value).toBe('Concepción');

    // Al cambiar de región se reinicia la comuna y se cargan las de la nueva región
    fireEvent.change(selectRegion, { target: { value: 'Valparaíso' } });
    expect(selectComuna.value).toBe('');
    expect(
      screen.getByRole('option', { name: 'Viña del Mar' })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('option', { name: 'Concepción' })
    ).not.toBeInTheDocument();
  });

  it('muestra prefijo +56 y limita el número de teléfono a un máximo de 9 dígitos', () => {
    render(
      <MemoryRouter>
        <CheckoutPage />
      </MemoryRouter>
    );

    expect(screen.getByText('+56')).toBeInTheDocument();
    const inputTelefono = screen.getByLabelText('Teléfono') as HTMLInputElement;

    fireEvent.change(inputTelefono, {
      target: { value: '91234-5678999abc' }
    });

    expect(inputTelefono.value).toBe('912345678');
    expect(inputTelefono.value).toHaveLength(9);
  });

  it('completa automáticamente los datos de tarjeta de prueba con el botón Usar tarjeta demo', () => {
    render(
      <MemoryRouter>
        <CheckoutPage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Usar tarjeta demo/i }));

    expect(
      (screen.getByLabelText('Número de tarjeta de prueba') as HTMLInputElement)
        .value
    ).toBe('4242 4242 4242 4242');
    expect(
      (screen.getByLabelText('Vencimiento') as HTMLInputElement).value
    ).toBe('12/99');
    expect(
      (screen.getByLabelText('CVV de prueba') as HTMLInputElement).value
    ).toBe('123');
  });
});
