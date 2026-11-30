import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AUTH_TOKEN_KEY } from '../services/api.config';
import ProtectedRoutes from '../utils/ProtectedRoutes';

describe('ProtectedRoutes (control de acceso JWT y roles en frontend)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('redirige a /login cuando no existe authToken en localStorage', async () => {
    render(
      <MemoryRouter initialEntries={['/favoritos']}>
        <Routes>
          <Route path="/login" element={<div>Pantalla Login</div>} />
          <Route element={<ProtectedRoutes />}>
            <Route path="/favoritos" element={<div>Vista Favoritos</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('Pantalla Login')).toBeInTheDocument();
    expect(screen.queryByText('Vista Favoritos')).not.toBeInTheDocument();
  });

  it('permite acceder a la ruta protegida cuando GET /api/protected responde 200 OK', async () => {
    localStorage.setItem(AUTH_TOKEN_KEY, 'jwt-valido-123');

    const spyFetch = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        valid: true,
        usuario: {
          id: 2,
          nombre: 'Cliente Activo',
          email: 'cliente@modaestilo.cl',
          rol: 'CLIENTE',
          activo: true
        }
      })
    } as unknown as Response);

    render(
      <MemoryRouter initialEntries={['/favoritos']}>
        <Routes>
          <Route path="/login" element={<div>Pantalla Login</div>} />
          <Route element={<ProtectedRoutes />}>
            <Route path="/favoritos" element={<div>Vista Favoritos</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('Vista Favoritos')).toBeInTheDocument();
    expect(spyFetch).toHaveBeenCalledWith(
      expect.stringContaining('/protected'),
      expect.objectContaining({
        method: 'GET',
        headers: { Authorization: 'Bearer jwt-valido-123' }
      })
    );
  });

  it('bloquea con Acceso restringido cuando un CLIENTE intenta entrar a /admin (403)', async () => {
    localStorage.setItem(AUTH_TOKEN_KEY, 'jwt-cliente-sin-admin');

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 403,
      json: async () => ({ mensaje: 'Requiere rol ADMIN' })
    } as unknown as Response);

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route path="/login" element={<div>Pantalla Login</div>} />
          <Route element={<ProtectedRoutes requireAdmin />}>
            <Route path="/admin" element={<div>Panel Admin Secreto</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('Acceso restringido')).toBeInTheDocument();
    expect(screen.queryByText('Panel Admin Secreto')).not.toBeInTheDocument();
  });
});
