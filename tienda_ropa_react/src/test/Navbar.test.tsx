import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Navbar from '../components/Navbar';
import { AUTH_TOKEN_KEY, SESION_USUARIO_KEY } from '../services/api.config';
import { guardarSesionUsuario } from '../services/usuario.service';

vi.mock('../hooks/useCarrito', () => ({
  default: () => ({
    carrito: null,
    loading: false,
    error: null,
    totalUnidades: 3,
    recargar: vi.fn(),
    agregarAlCarrito: vi.fn(),
    obtenerCantidadEnCarrito: vi.fn(() => 0),
    cambiarCantidad: vi.fn(),
    quitarItem: vi.fn(),
    vaciar: vi.fn()
  })
}));

describe('Navbar (persistencia de sesión y visibilidad según rol)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('muestra Iniciar Sesión, Registrarse y contador de bolsa sin sesión activa', () => {
    render(
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>
    );

    expect(screen.getByText('Iniciar Sesión')).toBeInTheDocument();
    expect(screen.getByText('Registrarse')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.queryByText('Panel Admin')).not.toBeInTheDocument();
  });

  it('oculta Panel Admin para usuarios con rol CLIENTE autenticado con JWT', () => {
    guardarSesionUsuario(
      {
        id: 5,
        nombre: 'Sofía Cliente',
        email: 'sofia@modaestilo.cl',
        rol: 'CLIENTE',
        activo: true
      },
      'jwt-token-cliente-demo'
    );

    render(
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>
    );

    expect(screen.getByText('Sofía Cliente')).toBeInTheDocument();
    expect(screen.getByText('Mis favoritos')).toBeInTheDocument();
    expect(screen.queryByText('Panel Admin')).not.toBeInTheDocument();
  });

  it('muestra Panel Admin para rol ADMIN y limpia el JWT al cerrar sesión', () => {
    guardarSesionUsuario(
      {
        id: 1,
        nombre: 'Admin Moda',
        email: 'admin@modaestilo.cl',
        rol: 'ADMIN',
        activo: true
      },
      'jwt-token-admin-demo'
    );

    render(
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>
    );

    expect(screen.getByText('Panel Admin')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Cerrar Sesión/i }));

    expect(localStorage.getItem(AUTH_TOKEN_KEY)).toBeNull();
    expect(localStorage.getItem(SESION_USUARIO_KEY)).toBeNull();
  });
});
