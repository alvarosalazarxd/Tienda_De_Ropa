import axios, { AxiosInstance } from 'axios';

/**
 * URL base del API Gateway (puerto 8080), punto único de entrada
 * para los microservicios de usuarios, productos, carrito y pedidos.
 */
export const API_GATEWAY_URL =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api';

/**
 * Clave estándar en localStorage para el JWT (misma convención 'authToken').
 */
export const AUTH_TOKEN_KEY = 'authToken';
export const SESION_USUARIO_KEY = 'usuario_activo';

export function obtenerAuthToken(): string | null {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function guardarAuthToken(token: string): void {
  try {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
  } catch {
    // ignorar errores de almacenamiento local
  }
}

export function eliminarAuthToken(): void {
  try {
    localStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {
    // ignorar errores de almacenamiento local
  }
}

/**
 * Adjunta automáticamente Authorization: Bearer <authToken> a las peticiones Axios
 * y limpia la sesión local si el servidor responde 401 (token expirado o inválido).
 */
export function aplicarInterceptorAuth(client: AxiosInstance): AxiosInstance {
  client.interceptors.request.use((config) => {
    const token = obtenerAuthToken();
    if (token) {
      config.headers.set('Authorization', `Bearer ${token}`);
    }
    return config;
  });

  client.interceptors.response.use(
    (response) => response,
    (error) => {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        const url = error.config?.url ?? '';
        const esLogin =
          url.includes('/login') || url.includes('/auth/login');
        if (!esLogin && obtenerAuthToken()) {
          eliminarAuthToken();
          try {
            localStorage.removeItem(SESION_USUARIO_KEY);
          } catch {
            // ignorar
          }
          window.dispatchEvent(new Event('sesionActualizada'));
        }
      }
      return Promise.reject(error);
    }
  );

  return client;
}

/**
 * Extrae el mensaje legible enviado por Spring Boot (mensaje / message / detail)
 * o retorna un mensaje por defecto amigable.
 */
export function extraerMensajeError(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as
      | { mensaje?: string; message?: string; detail?: string }
      | string
      | undefined;
    if (typeof data === 'string' && data.trim()) {
      return data.trim();
    }
    if (data && typeof data === 'object') {
      if (data.mensaje && data.mensaje.trim()) return data.mensaje.trim();
      if (data.message && data.message.trim()) return data.message.trim();
      if (data.detail && data.detail.trim()) return data.detail.trim();
    }
    if (!err.response) {
      return 'No se pudo conectar con los microservicios a través del Gateway (puerto 8080).';
    }
  }
  return fallback;
}
