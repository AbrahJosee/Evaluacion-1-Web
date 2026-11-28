/* eslint-disable react/only-export-components -- helpers de test, no usan fast refresh */
import { act, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SesionProvider } from '../sesion';
import { CatalogoProvider } from '../catalogo';
import { limpiarSesion } from '../api';
import productos from '../data/productos.json';
import categorias from '../data/categorias.json';
import usuariosJson from '../data/usuarios.json';

// Los tests entregan el catálogo directamente: no se hace fetch a GET /productos ni /categorias.
export const CATALOGO = { productos, categorias };

export function Proveedores({ children, catalogo = CATALOGO }) {
  return (
    <SesionProvider>
      <CatalogoProvider inicial={catalogo}>{children}</CatalogoProvider>
    </SesionProvider>
  );
}

export function renderConRouter(ui, ruta = '/') {
  return render(ui, {
    wrapper: ({ children }) => (
      <MemoryRouter initialEntries={[ruta]}>
        <Proveedores>{children}</Proveedores>
      </MemoryRouter>
    ),
  });
}

export function renderConProveedores(ui) {
  return render(ui, { wrapper: Proveedores });
}

// Respuesta HTTP falsa para window.fetch. Solo usa promesas ya resueltas (microtareas), así
// funciona también con jasmine.clock() instalado.
export function respuesta(status, cuerpo) {
  const texto = cuerpo === undefined ? '' : JSON.stringify(cuerpo);
  return Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    text: () => Promise.resolve(texto),
  });
}

// Deja que terminen las promesas pendientes (fetch simulado + setState).
export async function esperarApi() {
  for (let i = 0; i < 10; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    await act(async () => {});
  }
}

// Usuarios del backend: con id y sin contraseña (el backend nunca la devuelve).
export const USUARIOS = usuariosJson.map(({ password: _password, ...u }, i) => ({
  id: `u${i + 1}`,
  ...u,
}));
export const ADMIN = USUARIOS.find((u) => u.tipoUsuario === 'administrador');
export const VENDEDOR = USUARIOS.find((u) => u.tipoUsuario === 'vendedor');
export const CLIENTE = USUARIOS.find((u) => u.tipoUsuario === 'cliente');

export function sesion(usuario, n = 1) {
  return { accessToken: `access-${n}`, refreshToken: `refresh-${n}`, usuario };
}

// Backend simulado con las credenciales de usuarios.json.
export function rutasLogin() {
  return {
    'POST /auth/login': ({ correo, password }) => {
      const u = usuariosJson.find((x) => x.correo === correo && x.password === password);
      return u
        ? [200, sesion(USUARIOS.find((x) => x.correo === correo))]
        : [401, { detail: 'Correo o contraseña incorrectos' }];
    },
    'POST /auth/logout': () => [204],
  };
}

// Simula el backend: `rutas` es { 'POST /auth/login': (body, headers) => [status, cuerpo] }.
// Devuelve el spy para revisar las llamadas.
export function simularApi(rutas) {
  return spyOn(window, 'fetch').and.callFake((url, opciones = {}) => {
    const ruta = url.replace(/^.*\/api\/v1/, '');
    const clave = `${opciones.method ?? 'GET'} ${ruta}`;
    const manejador =
      rutas[clave] ??
      rutas[`${opciones.method ?? 'GET'} ${ruta.replace(/\/[^/]+$/, '/*')}`];
    if (!manejador) return respuesta(404, { detail: `Sin simulación para ${clave}` });
    const body = opciones.body ? JSON.parse(opciones.body) : undefined;
    const [status, cuerpo] = manejador(body, opciones.headers ?? {});
    return respuesta(status, cuerpo);
  });
}

// Deja el cliente de la API como recién cargada la página.
export function reiniciarSesion() {
  limpiarSesion();
  sessionStorage.clear();
}
