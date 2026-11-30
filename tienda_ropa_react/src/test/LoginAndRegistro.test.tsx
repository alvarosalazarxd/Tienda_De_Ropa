import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import LoginPage from '../pages/LoginPage';
import RegistroPage from '../pages/RegistroPage';
import { AUTH_TOKEN_KEY } from '../services/api.config';
import UsuarioService from '../services/usuario.service';

vi.mock('../services/usuario.service', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../services/usuario.service')>();
  return {
    ...actual,
    default: {
      ...actual.default,
      login: vi.fn(),
      obtenerPorEmail: vi.fn(),
      crear: vi.fn()
    }
  };
});

vi.mock('../services/carrito.service', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../services/carrito.service')>();
  return {
    ...actual,
    default: {
      ...actual.default,
      obtener: vi.fn().mockResolvedValue({ items: [], total: 0 }),
      agregarItem: vi.fn(),
      vaciar: vi.fn()
    }
  };
});

describe('LoginPage y RegistroPage (validaciones y flujo JWT con mocks)', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('LoginPage muestra mensaje de error si el formulario se envía vacío', async () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
        </Routes>
      </MemoryRouter>
    );

    const form = container.querySelector('form');
    expect(form).not.toBeNull();
    fireEvent.submit(form!);

    expect(
      await screen.findByText('Ingresa tu correo y contraseña.')
    ).toBeInTheDocument();
    expect(UsuarioService.login).not.toHaveBeenCalled();
  });

  it('LoginPage guarda authToken en localStorage y redirige a /admin para rol ADMIN', async () => {
    vi.mocked(UsuarioService.login).mockResolvedValueOnce({
      token: 'jwt.simulado.admin',
      usuario: {
        id: 1,
        nombre: 'Admin Moda',
        email: 'admin@modaestilo.cl',
        rol: 'ADMIN',
        activo: true
      }
    });

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/admin" element={<div>Panel Admin Cargado</div>} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/Correo Electrónico/i), {
      target: { value: 'admin@modaestilo.cl' }
    });
    fireEvent.change(screen.getByLabelText(/Contraseña/i), {
      target: { value: 'admin123' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));

    expect(
      await screen.findByText('Panel Admin Cargado')
    ).toBeInTheDocument();
    expect(localStorage.getItem(AUTH_TOKEN_KEY)).toBe('jwt.simulado.admin');
    expect(UsuarioService.login).toHaveBeenCalledWith(
      'admin@modaestilo.cl',
      'admin123'
    );
  });

  it('LoginPage muestra error amigable cuando las credenciales son rechazadas', async () => {
    const spyConsole = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});
    vi.mocked(UsuarioService.login).mockRejectedValueOnce(
      new Error('Unauthorized')
    );

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/Correo Electrónico/i), {
      target: { value: 'error@modaestilo.cl' }
    });
    fireEvent.change(screen.getByLabelText(/Contraseña/i), {
      target: { value: 'mala123' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));

    expect(
      await screen.findByText(/Correo o contraseña incorrectos/i)
    ).toBeInTheDocument();
    expect(localStorage.getItem(AUTH_TOKEN_KEY)).toBeNull();

    spyConsole.mockRestore();
  });

  it('RegistroPage valida longitud mínima de contraseña y coincidencia antes de llamar a la API', async () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/registro']}>
        <Routes>
          <Route path="/registro" element={<RegistroPage />} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByPlaceholderText('Juan Antonio'), {
      target: { value: 'Camila' }
    });
    fireEvent.change(screen.getByPlaceholderText('González Soto'), {
      target: { value: 'Rojas' }
    });
    fireEvent.change(screen.getByPlaceholderText('Ej.: nicolas'), {
      target: { value: 'camila.rojas' }
    });

    const camposPass = screen.getAllByPlaceholderText('••••••••');
    fireEvent.change(camposPass[0], { target: { value: '123' } });
    fireEvent.change(camposPass[1], { target: { value: '123' } });
    fireEvent.submit(container.querySelector('form')!);

    expect(
      await screen.findByText('La contraseña debe tener al menos 6 caracteres.')
    ).toBeInTheDocument();

    fireEvent.change(camposPass[0], { target: { value: 'clave123' } });
    fireEvent.change(camposPass[1], { target: { value: 'otra456' } });
    fireEvent.submit(container.querySelector('form')!);

    await waitFor(() => {
      expect(
        screen.getByText('Las contraseñas no coinciden.')
      ).toBeInTheDocument();
    });
    expect(UsuarioService.crear).not.toHaveBeenCalled();
  });
});
