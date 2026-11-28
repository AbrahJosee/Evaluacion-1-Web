// Cliente de la API REST de Lumina Home (backend Spring Boot).
//
// Manejo de tokens:
// - El access token (15 min) vive solo en memoria: no queda escrito en ningún storage.
// - El refresh token (7 días) y los datos del usuario se guardan en sessionStorage, para que la
//   sesión sobreviva a una recarga de página pero se cierre al cerrar la pestaña.
// - Al recargar, el access token en memoria se perdió: la primera llamada privada pide uno nuevo
//   con el refresh token. Si el backend responde 401 (token vencido), se renueva una vez y se
//   reintenta la petición. Si el refresh también falla, se cierra la sesión.

export const API_URL = import.meta.env?.VITE_API_URL ?? 'http://localhost:8081/api/v1';
export const CLAVE_SESION = 'lumina_sesion';
export const EVENTO_SESION_EXPIRADA = 'lumina:sesion-expirada';

let accessToken = null;
let renovacionEnCurso = null;

export class ApiError extends Error {
  constructor(status, mensaje) {
    super(mensaje);
    this.status = status;
  }
}

const MENSAJES = {
  400: 'Los datos enviados no son válidos.',
  401: 'Tu sesión expiró. Inicia sesión nuevamente.',
  403: 'No tienes permisos para esta acción.',
  404: 'No encontramos lo que buscabas.',
  409: 'La operación entra en conflicto con los datos actuales.',
};

// ---------- Sesión guardada ----------

export function sesionGuardada() {
  try {
    const sesion = JSON.parse(sessionStorage.getItem(CLAVE_SESION));
    return sesion?.refreshToken && sesion.usuario ? sesion : null;
  } catch {
    return null;
  }
}

function guardarSesion({ accessToken: access, refreshToken, usuario }) {
  accessToken = access;
  sessionStorage.setItem(CLAVE_SESION, JSON.stringify({ refreshToken, usuario }));
}

export function limpiarSesion() {
  accessToken = null;
  sessionStorage.removeItem(CLAVE_SESION);
}

// ---------- HTTP ----------

async function llamar(ruta, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let respuesta;
  try {
    respuesta = await fetch(API_URL + ruta, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      0,
      'No se pudo conectar con el servidor. Revisa que el backend esté corriendo.',
    );
  }

  const texto = respuesta.status === 204 ? '' : await respuesta.text();
  let datos = null;
  try {
    datos = texto ? JSON.parse(texto) : null;
  } catch {
    datos = null;
  }
  if (!respuesta.ok) {
    // El backend responde los errores en formato ProblemDetail: { status, title, detail }.
    throw new ApiError(
      respuesta.status,
      datos?.detail ?? MENSAJES[respuesta.status] ?? 'Error del servidor.',
    );
  }
  return datos;
}

// Pide un access token nuevo con el refresh token. Si varias peticiones lo necesitan al mismo
// tiempo, todas esperan la misma renovación: el backend rota el refresh token y un segundo
// intento con el token viejo sería rechazado.
export function renovarSesion() {
  if (!renovacionEnCurso) {
    const guardada = sesionGuardada();
    const peticion = guardada
      ? llamar('/auth/refresh', {
          method: 'POST',
          body: { refreshToken: guardada.refreshToken },
        })
      : Promise.reject(new ApiError(401, MENSAJES[401]));

    renovacionEnCurso = peticion
      .then((sesion) => {
        guardarSesion(sesion);
        return sesion;
      })
      .catch((error) => {
        // Solo un 401 significa que la sesión ya no sirve; si el servidor no responde, se conserva.
        if (error.status === 401) {
          limpiarSesion();
          window.dispatchEvent(new Event(EVENTO_SESION_EXPIRADA));
        }
        throw error;
      })
      .finally(() => {
        renovacionEnCurso = null;
      });
  }
  return renovacionEnCurso;
}

// Llamada a la API. Con { auth: true } agrega el access token y lo renueva si hace falta.
export async function api(ruta, { auth = false, ...opciones } = {}) {
  if (!auth) return llamar(ruta, opciones);

  if (!accessToken) await renovarSesion();
  try {
    return await llamar(ruta, { ...opciones, token: accessToken });
  } catch (error) {
    if (error.status !== 401) throw error;
    await renovarSesion();
    return llamar(ruta, { ...opciones, token: accessToken });
  }
}

// ---------- Autenticación ----------

export async function login(correo, password) {
  const sesion = await llamar('/auth/login', {
    method: 'POST',
    body: { correo, password },
  });
  guardarSesion(sesion);
  return sesion.usuario;
}

export function registrar(datos) {
  return llamar('/auth/registro', { method: 'POST', body: datos });
}

export async function logout() {
  try {
    if (sesionGuardada()) await api('/auth/logout', { method: 'POST', auth: true });
  } catch {
    // Aunque el servidor no responda, la sesión local se cierra igual.
  } finally {
    limpiarSesion();
  }
}

// Solo para tests: olvida el access token en memoria (simula una recarga de página).
export function _olvidarAccessToken() {
  accessToken = null;
}
