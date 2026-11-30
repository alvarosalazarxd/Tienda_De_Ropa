import axios from 'axios';
import {
  API_GATEWAY_URL,
  aplicarInterceptorAuth,
  eliminarAuthToken,
  guardarAuthToken,
  obtenerAuthToken,
  SESION_USUARIO_KEY
} from './api.config';

export type RolUsuario = 'CLIENTE' | 'ADMIN';

export interface Usuario {
  id: number;
  nombre: string;
  email: string;
  password?: string;
  rol: RolUsuario;
  activo: boolean;
  favoritos?: number[];
}

export interface UsuarioPayload {
  nombre: string;
  email: string;
  password: string;
}

export interface LoginRespuesta {
  token: string;
  usuario: Usuario;
  message?: string;
}

export interface VerificacionTokenRespuesta {
  valid: boolean;
  message?: string;
  usuario?: Usuario;
}

// Todas las peticiones pasan por el API Gateway (8080 -> usuario 8081)
const API_BASE_URL =
  import.meta.env.VITE_API_USUARIOS_URL ?? API_GATEWAY_URL;

const apiClient = aplicarInterceptorAuth(
  axios.create({
    baseURL: API_BASE_URL,
    headers: {
      'Content-Type': 'application/json'
    }
  })
);

const resource = '/usuarios';

export const UsuarioService = {
  async login(email: string, password: string): Promise<LoginRespuesta> {
    const { data } = await apiClient.post<LoginRespuesta>('/login', {
      email,
      password
    });
    return data;
  },

  async verificarToken(
    requireAdmin = false
  ): Promise<VerificacionTokenRespuesta> {
    const ruta = requireAdmin ? '/protected/admin' : '/protected';
    const { data } = await apiClient.get<VerificacionTokenRespuesta>(ruta);
    return data;
  },

  async listar(): Promise<Usuario[]> {
    const { data } = await apiClient.get<Usuario[]>(resource);
    return Array.isArray(data) ? data : [];
  },

  async obtener(id: number): Promise<Usuario> {
    const { data } = await apiClient.get<Usuario>(`${resource}/${id}`);
    return data;
  },

  async obtenerPorEmail(email: string): Promise<Usuario | null> {
    try {
      const { data } = await apiClient.get<Usuario>(
        `${resource}/email/${encodeURIComponent(email)}`
      );
      return data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        return null;
      }
      throw error;
    }
  },

  async crear(usuario: UsuarioPayload): Promise<Usuario> {
    const { data } = await apiClient.post<Usuario>(resource, usuario);
    return data;
  },

  async actualizar(id: number, usuario: UsuarioPayload): Promise<Usuario> {
    const { data } = await apiClient.put<Usuario>(`${resource}/${id}`, usuario);
    return data;
  },

  async cambiarRol(id: number, rol: RolUsuario): Promise<Usuario> {
    const { data } = await apiClient.patch<Usuario>(
      `${resource}/${id}/rol`,
      null,
      { params: { rol } }
    );
    return data;
  },

  async deshabilitar(id: number): Promise<Usuario> {
    const { data } = await apiClient.patch<Usuario>(
      `${resource}/${id}/deshabilitar`
    );
    return data;
  },

  async habilitar(id: number): Promise<Usuario> {
    const { data } = await apiClient.patch<Usuario>(
      `${resource}/${id}/habilitar`
    );
    return data;
  },

  async obtenerFavoritos(id: number): Promise<number[]> {
    const { data } = await apiClient.get<number[]>(
      `${resource}/${id}/favoritos`
    );
    return Array.isArray(data) ? data : [];
  },

  async agregarFavorito(id: number, productoId: number): Promise<number[]> {
    const { data } = await apiClient.post<number[]>(
      `${resource}/${id}/favoritos/${productoId}`
    );
    return Array.isArray(data) ? data : [];
  },

  async eliminarFavorito(id: number, productoId: number): Promise<number[]> {
    const { data } = await apiClient.delete<number[]>(
      `${resource}/${id}/favoritos/${productoId}`
    );
    return Array.isArray(data) ? data : [];
  }
};

// Manejo de sesión autenticada con JWT ('authToken') en el navegador
export function obtenerSesionUsuario(): Usuario | null {
  try {
    const token = obtenerAuthToken();
    if (!token) return null;
    const data = localStorage.getItem(SESION_USUARIO_KEY);
    if (!data) return null;
    return JSON.parse(data) as Usuario;
  } catch {
    return null;
  }
}

export function guardarSesionUsuario(
  usuario: Usuario,
  token?: string
): void {
  if (token) {
    guardarAuthToken(token);
  }
  const datosSeguros: Usuario = {
    id: usuario.id,
    nombre: usuario.nombre,
    email: usuario.email,
    rol: usuario.rol,
    activo: usuario.activo,
    favoritos: usuario.favoritos
  };
  localStorage.setItem(SESION_USUARIO_KEY, JSON.stringify(datosSeguros));
  window.dispatchEvent(new Event('sesionActualizada'));
  window.dispatchEvent(new Event('carritoActualizado'));
}

export function cerrarSesionUsuario(): void {
  eliminarAuthToken();
  localStorage.removeItem(SESION_USUARIO_KEY);
  window.dispatchEvent(new Event('sesionActualizada'));
  window.dispatchEvent(new Event('carritoActualizado'));
}

export default UsuarioService;
