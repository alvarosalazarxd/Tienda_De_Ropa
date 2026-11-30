import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CarritoPage from '../pages/CarritoPage';
import {
  esEstadoPedidoPagado,
  obtenerNombreItemPedido,
  obtenerTransicionesEstadoPedido
} from '../services/pedido.service';
import {
  esProductoActivo,
  formatearPrecioCLP,
  Producto
} from '../services/producto.service';

const mockCambiarCantidad = vi.fn();
const mockQuitarItem = vi.fn();
const mockVaciar = vi.fn();

const estadoCarritoMock = {
  carrito: {
    id: 1,
    usuarioId: 5,
    total: 59980,
    items: [
      {
        id: 100,
        productoId: 1,
        nombreProducto: 'Chaqueta Denim',
        cantidad: 2,
        precioUnitario: 29990,
        subtotal: 59980
      }
    ]
  } as {
    id: number;
    usuarioId: number;
    total: number;
    items: Array<{
      id: number;
      productoId: number;
      nombreProducto: string;
      cantidad: number;
      precioUnitario: number;
      subtotal: number;
    }>;
  } | null,
  loading: false,
  error: null as Error | null
};

const productosMock: Producto[] = [
  {
    id: 1,
    nombre: 'Chaqueta Denim',
    descripcion: 'Mezclilla urbana',
    precio: 29990,
    categoria: 'URBANO',
    stock: 2,
    stockMinimo: 1,
    activo: true
  }
];

vi.mock('../hooks/useCarrito', () => ({
  default: () => ({
    ...estadoCarritoMock,
    totalUnidades:
      estadoCarritoMock.carrito?.items.reduce(
        (acc, item) => acc + item.cantidad,
        0
      ) ?? 0,
    recargar: vi.fn(),
    agregarAlCarrito: vi.fn(),
    obtenerCantidadEnCarrito: vi.fn(() => 2),
    cambiarCantidad: mockCambiarCantidad,
    quitarItem: mockQuitarItem,
    vaciar: mockVaciar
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

describe('CarritoPage y reglas de negocio de servicios', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    estadoCarritoMock.loading = false;
    estadoCarritoMock.carrito = {
      id: 1,
      usuarioId: 5,
      total: 59980,
      items: [
        {
          id: 100,
          productoId: 1,
          nombreProducto: 'Chaqueta Denim',
          cantidad: 2,
          precioUnitario: 29990,
          subtotal: 59980
        }
      ]
    };
  });

  it('CarritoPage muestra prendas, total y deshabilita incremento al alcanzar stock máximo', () => {
    render(
      <MemoryRouter>
        <CarritoPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Chaqueta Denim')).toBeInTheDocument();
    expect(screen.getAllByText(/59\.980/).length).toBeGreaterThan(0);

    const botonSumar = screen.getByRole('button', { name: '+' });
    expect(botonSumar).toBeDisabled();

    const inputCantidad = screen.getByDisplayValue('2');
    fireEvent.change(inputCantidad, { target: { value: '5' } });
    expect(
      screen.getByText(/Solo quedan 2 unidades disponibles de Chaqueta Denim/i)
    ).toBeInTheDocument();
    expect(mockCambiarCantidad).not.toHaveBeenCalled();
  });

  it('CarritoPage muestra mensaje de carrito vacío cuando no hay ítems', () => {
    estadoCarritoMock.carrito = {
      id: 1,
      usuarioId: 5,
      total: 0,
      items: []
    };

    render(
      <MemoryRouter>
        <CarritoPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Tu carrito está vacío')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Explorar Catálogo/i })
    ).toBeInTheDocument();
  });

  it('obtenerTransicionesEstadoPedido respeta el ciclo de vida y bloquea estados cerrados', () => {
    expect(obtenerTransicionesEstadoPedido('PENDIENTE')).toEqual([
      'PAGADO',
      'CANCELADO'
    ]);
    expect(obtenerTransicionesEstadoPedido('PAGADO')).toEqual([
      'PREPARANDO',
      'ENVIADO',
      'ENTREGADO',
      'REEMBOLSADO'
    ]);
    expect(obtenerTransicionesEstadoPedido('CANCELADO')).toEqual([]);
    expect(obtenerTransicionesEstadoPedido('REEMBOLSADO')).toEqual([]);
    expect(esEstadoPedidoPagado('PAGADO')).toBe(true);
    expect(esEstadoPedidoPagado('PENDIENTE')).toBe(false);
  });

  it('helpers de producto y pedido conservan nombres históricos y detectan retiro lógico', () => {
    expect(formatearPrecioCLP(29990)).toMatch(/29\.990/);
    expect(esProductoActivo({ ...productosMock[0], activo: true })).toBe(true);
    expect(esProductoActivo({ ...productosMock[0], activo: false })).toBe(false);

    const nombreHistorico = obtenerNombreItemPedido(
      {
        productoId: 999,
        nombreProducto: 'Abrigo Edición Limitada',
        cantidad: 1,
        precioUnitario: 79990
      },
      new Map()
    );
    expect(nombreHistorico).toBe('Abrigo Edición Limitada');
  });
});
