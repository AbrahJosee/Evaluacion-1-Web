import { screen, cleanup, fireEvent } from '@testing-library/react';
import Admin from '../admin/Admin';
import { seccionesDe } from '../admin/secciones';
import {
  ADMIN,
  USUARIOS,
  VENDEDOR,
  esperarApi,
  reiniciarSesion,
  renderConProveedores,
  rutasLogin,
  sesion,
  simularApi,
} from './utils';

const ORDENES = [
  {
    id: '665f00000000000000abc123',
    correo: 'camila.ibanez@gmail.com',
    items: [
      {
        codigo: 'LMP-001',
        nombre: 'Lámpara Colgante Nordic Oak',
        precio: 45990,
        cantidad: 2,
      },
    ],
    total: 91980,
    estado: 'pendiente',
    fecha: '2026-11-20T15:30:00Z',
  },
];

function rutasPanel(extra = {}) {
  return {
    ...rutasLogin(),
    'POST /auth/refresh': () => [200, sesion(VENDEDOR, 2)],
    'GET /usuarios': () => [200, USUARIOS],
    'GET /ordenes': () => [200, ORDENES],
    ...extra,
  };
}

function iniciarSesion(correo, password) {
  fireEvent.change(document.getElementById('login-correo'), {
    target: { value: correo },
  });
  fireEvent.change(document.getElementById('login-password'), {
    target: { value: password },
  });
  fireEvent.submit(document.querySelector('form'));
}

function secciones() {
  return [...document.querySelectorAll('aside .nav-link[href^="#"]')].map((a) =>
    a.textContent.trim(),
  );
}

describe('Panel de administración', () => {
  afterEach(() => {
    cleanup();
    reiniciarSesion();
  });

  it('el vendedor solo tiene Productos y Órdenes; el administrador, todo', () => {
    expect(seccionesDe('vendedor').map((s) => s.id)).toEqual(['productos', 'ordenes']);
    expect(seccionesDe('administrador').map((s) => s.id)).toEqual([
      'dashboard',
      'productos',
      'ordenes',
      'categorias',
      'usuarios',
    ]);
    expect(seccionesDe('cliente')).toEqual([]);
  });

  it('pide iniciar sesión y muestra el dashboard a un administrador', async () => {
    simularApi(rutasPanel());
    renderConProveedores(<Admin />);
    expect(screen.getByRole('heading', { name: 'Inicio de sesión' })).toBeTruthy();

    iniciarSesion('ab.herreraa@duoc.cl', 'admin123');
    await esperarApi();

    expect(screen.getByText('¡Bienvenido, Abraham!')).toBeTruthy();
    expect(screen.getByText('Productos publicados')).toBeTruthy();
    expect(secciones()).toEqual([
      'Dashboard',
      'Productos',
      'Órdenes',
      'Categorías',
      'Usuarios',
    ]);
  });

  it('no deja entrar a un usuario con perfil cliente', async () => {
    simularApi(rutasPanel());
    renderConProveedores(<Admin />);

    iniciarSesion('camila.ibanez@gmail.com', 'cliente123');
    await esperarApi();

    expect(screen.getByRole('alert').textContent).toContain('no tiene acceso');
    expect(screen.queryByText('Productos publicados')).toBeNull();
  });

  it('al vendedor le muestra solo productos y órdenes, sin botones de edición', async () => {
    simularApi(rutasPanel());
    renderConProveedores(<Admin />);

    iniciarSesion('matias.reyes@luminahome.cl', 'vendedor123');
    await esperarApi();

    expect(secciones()).toEqual(['Productos', 'Órdenes']);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Productos');
    expect(screen.queryByRole('button', { name: 'Nuevo producto' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Editar/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Eliminar/ })).toBeNull();

    // Puede ver el detalle de un producto.
    fireEvent.click(
      screen.getByRole('button', { name: 'Ver Lámpara Colgante Nordic Oak' }),
    );
    expect(screen.getByRole('dialog').textContent).toContain('LMP-001');
  });

  it('el vendedor ve el detalle de una orden pero no puede cambiar su estado', async () => {
    simularApi(rutasPanel());
    renderConProveedores(<Admin />);
    iniciarSesion('matias.reyes@luminahome.cl', 'vendedor123');
    await esperarApi();

    fireEvent.click(screen.getAllByRole('link', { name: 'Órdenes' })[0]);
    await esperarApi();
    fireEvent.click(screen.getByRole('button', { name: 'Ver orden #ABC123' }));

    const dialogo = screen.getByRole('dialog');
    expect(dialogo.textContent).toContain('Lámpara Colgante Nordic Oak');
    expect(dialogo.textContent).not.toContain('Cambiar estado');
  });

  it('el administrador cambia el estado de una orden con PUT /ordenes/{id}/estado', async () => {
    const api = simularApi(
      rutasPanel({
        'PUT /ordenes/665f00000000000000abc123/estado': ({ estado }) => [
          200,
          { ...ORDENES[0], estado },
        ],
      }),
    );
    renderConProveedores(<Admin />);
    iniciarSesion('ab.herreraa@duoc.cl', 'admin123');
    await esperarApi();

    fireEvent.click(screen.getAllByRole('link', { name: 'Órdenes' })[0]);
    await esperarApi();
    fireEvent.click(screen.getByRole('button', { name: 'Ver orden #ABC123' }));
    fireEvent.click(screen.getByRole('button', { name: 'enviada' }));
    await esperarApi();

    const put = api.calls.all().find((c) => c.args[1]?.method === 'PUT');
    expect(JSON.parse(put.args[1].body)).toEqual({ estado: 'enviada' });
    expect(screen.getByRole('dialog').textContent).toContain('entregada');
  });

  it('filtra la tabla de productos con el buscador', async () => {
    simularApi(rutasPanel());
    renderConProveedores(<Admin />);
    iniciarSesion('ab.herreraa@duoc.cl', 'admin123');
    await esperarApi();

    fireEvent.click(screen.getByRole('button', { name: 'Ver productos' }));
    expect(document.querySelectorAll('tbody tr').length).toBe(14);

    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar productos' }), {
      target: { value: 'SMT' },
    });

    expect(document.querySelectorAll('tbody tr').length).toBe(4);
  });

  it('el administrador crea un producto con POST /productos', async () => {
    const api = simularApi(rutasPanel({ 'POST /productos': (body) => [201, body] }));
    renderConProveedores(<Admin />);
    iniciarSesion('ab.herreraa@duoc.cl', 'admin123');
    await esperarApi();
    fireEvent.click(screen.getByRole('button', { name: 'Ver productos' }));

    fireEvent.click(screen.getByRole('button', { name: 'Nuevo producto' }));
    fireEvent.change(document.getElementById('p-codigo'), {
      target: { value: 'lmp-099' },
    });
    fireEvent.change(document.getElementById('p-nombre'), {
      target: { value: 'Lámpara Test' },
    });
    fireEvent.change(document.getElementById('p-precio'), { target: { value: '19990' } });
    fireEvent.change(document.getElementById('p-stock'), { target: { value: '5' } });
    fireEvent.submit(document.getElementById('form-producto'));
    await esperarApi();

    const post = api.calls
      .all()
      .find((c) => c.args[0].endsWith('/productos') && c.args[1]?.method === 'POST');
    expect(JSON.parse(post.args[1].body)).toEqual(
      jasmine.objectContaining({
        codigo: 'LMP-099',
        nombre: 'Lámpara Test',
        precio: 19990,
        stock: 5,
        categoria: 'techo',
      }),
    );
    expect(post.args[1].headers.Authorization).toBe('Bearer access-1');
  });

  it('busca usuarios por RUN y muestra su perfil', async () => {
    simularApi(rutasPanel());
    renderConProveedores(<Admin />);
    iniciarSesion('ab.herreraa@duoc.cl', 'admin123');
    await esperarApi();

    fireEvent.click(screen.getByRole('button', { name: 'Ver usuarios' }));
    await esperarApi();
    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar usuarios' }), {
      target: { value: '179654326' },
    });

    const filas = document.querySelectorAll('tbody tr');
    expect(filas.length).toBe(1);
    expect(filas[0].textContent).toContain('vendedor');
  });

  it('entra directo si hay una sesión guardada (recarga) y la borra al salir', async () => {
    sessionStorage.setItem('lumina_sesion', JSON.stringify(sesion(VENDEDOR)));
    const api = simularApi(rutasPanel());
    renderConProveedores(<Admin />);
    await esperarApi();

    expect(api.calls.all().some((c) => c.args[0].endsWith('/auth/refresh'))).toBeTrue();
    expect(screen.getByText(/Matías · vendedor/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Salir/ }));
    await esperarApi();

    expect(sessionStorage.getItem('lumina_sesion')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Inicio de sesión' })).toBeTruthy();
  });

  it('si el refresh token ya no sirve, vuelve al login', async () => {
    sessionStorage.setItem('lumina_sesion', JSON.stringify(sesion(ADMIN)));
    simularApi(
      rutasPanel({
        'POST /auth/refresh': () => [401, { detail: 'Refresh token inválido' }],
      }),
    );
    renderConProveedores(<Admin />);
    await esperarApi();

    expect(screen.getByRole('heading', { name: 'Inicio de sesión' })).toBeTruthy();
    expect(sessionStorage.getItem('lumina_sesion')).toBeNull();
  });
});
