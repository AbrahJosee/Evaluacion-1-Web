import { screen, cleanup, fireEvent, within } from '@testing-library/react';
import TablaCategorias from '../admin/TablaCategorias';
import TablaProductos from '../admin/TablaProductos';
import TablaUsuarios from '../admin/TablaUsuarios';
import MisPedidos from '../components/MisPedidos';
import {
  ADMIN,
  CLIENTE,
  USUARIOS,
  esperarApi,
  reiniciarSesion,
  renderConProveedores,
  renderConRouter,
  sesion,
  simularApi,
} from './utils';

// Todas estas pantallas usan rutas privadas: se parte con la sesión guardada del usuario
// (como después de recargar la página) y el refresh entrega el access token.
function conSesion(usuario, rutas) {
  sessionStorage.setItem('lumina_sesion', JSON.stringify(sesion(usuario)));
  return simularApi({ 'POST /auth/refresh': () => [200, sesion(usuario, 2)], ...rutas });
}

function llamadas(api, metodo) {
  return api.calls.all().filter((c) => (c.args[1]?.method ?? 'GET') === metodo);
}

afterEach(() => {
  cleanup();
  reiniciarSesion();
});

describe('Mis pedidos (cliente)', () => {
  it('lista las órdenes del usuario con su estado y total', async () => {
    const api = conSesion(CLIENTE, {
      'GET /ordenes/mias': () => [
        200,
        [
          {
            id: 'aaaaaaaaaaaaaaaaaa000001',
            items: [
              {
                codigo: 'LMP-001',
                nombre: 'Lámpara Colgante Nordic Oak',
                precio: 45990,
                cantidad: 2,
              },
            ],
            total: 91980,
            estado: 'enviada',
            fecha: '2026-11-20T15:30:00Z',
          },
        ],
      ],
    });
    renderConRouter(<MisPedidos />);
    await esperarApi();

    expect(api.calls.mostRecent().args[1].headers.Authorization).toBe('Bearer access-2');
    expect(screen.getByText('Pedido #000001')).toBeTruthy();
    expect(screen.getByText('enviada')).toBeTruthy();
    expect(screen.getByText('2 × Lámpara Colgante Nordic Oak')).toBeTruthy();
  });

  it('muestra un mensaje si aún no hay pedidos', async () => {
    conSesion(CLIENTE, { 'GET /ordenes/mias': () => [200, []] });
    renderConRouter(<MisPedidos />);
    await esperarApi();

    expect(screen.getByText('Aún no tienes pedidos.')).toBeTruthy();
  });

  it('muestra el error y permite reintentar', async () => {
    let fallar = true;
    conSesion(CLIENTE, {
      'GET /ordenes/mias': () =>
        fallar ? [500, { detail: 'Error interno' }] : [200, []],
    });
    renderConRouter(<MisPedidos />);
    await esperarApi();
    expect(screen.getByRole('alert').textContent).toContain('Error interno');

    fallar = false;
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    await esperarApi();

    expect(screen.getByText('Aún no tienes pedidos.')).toBeTruthy();
  });
});

describe('CRUD de productos (administrador)', () => {
  it('edita un producto con PUT /productos/{codigo}', async () => {
    const api = conSesion(ADMIN, { 'PUT /productos/LMP-002': (body) => [200, body] });
    renderConProveedores(<TablaProductos editable />);

    fireEvent.click(
      screen.getByRole('button', { name: 'Editar Plafón LED Aura Redondo' }),
    );
    expect(document.getElementById('p-codigo').disabled).toBeTrue();
    fireEvent.change(document.getElementById('p-precio'), { target: { value: '29990' } });
    fireEvent.submit(document.getElementById('form-producto'));
    await esperarApi();

    const [put] = llamadas(api, 'PUT');
    expect(put.args[0]).toMatch(/\/productos\/LMP-002$/);
    expect(JSON.parse(put.args[1].body).precio).toBe(29990);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('pide confirmación antes de eliminar y llama a DELETE', async () => {
    const api = conSesion(ADMIN, { 'DELETE /productos/LMP-001': () => [204] });
    renderConProveedores(<TablaProductos editable />);

    fireEvent.click(
      screen.getByRole('button', { name: 'Eliminar Lámpara Colgante Nordic Oak' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'No' }));
    expect(llamadas(api, 'DELETE').length).toBe(0);

    fireEvent.click(
      screen.getByRole('button', { name: 'Eliminar Lámpara Colgante Nordic Oak' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Sí' }));
    await esperarApi();

    expect(llamadas(api, 'DELETE')[0].args[0]).toMatch(/\/productos\/LMP-001$/);
  });

  it('muestra el error del backend dentro del formulario', async () => {
    conSesion(ADMIN, {
      'POST /productos': () => [
        409,
        { detail: 'Ya existe un producto con código LMP-001' },
      ],
    });
    renderConProveedores(<TablaProductos editable />);

    fireEvent.click(screen.getByRole('button', { name: 'Nuevo producto' }));
    fireEvent.change(document.getElementById('p-codigo'), {
      target: { value: 'LMP-001' },
    });
    fireEvent.change(document.getElementById('p-nombre'), {
      target: { value: 'Repetido' },
    });
    fireEvent.submit(document.getElementById('form-producto'));
    await esperarApi();

    expect(within(screen.getByRole('dialog')).getByRole('alert').textContent).toContain(
      'Ya existe',
    );
  });
});

describe('CRUD de categorías (administrador)', () => {
  it('crea una categoría y no deja borrar las que tienen productos', async () => {
    const api = conSesion(ADMIN, { 'POST /categorias': (body) => [201, body] });
    renderConProveedores(<TablaCategorias />);

    expect(
      screen.getByRole('button', { name: 'Eliminar Lámparas de Techo' }).disabled,
    ).toBeTrue();

    fireEvent.click(screen.getByRole('button', { name: 'Nueva categoría' }));
    fireEvent.change(document.getElementById('c-id'), {
      target: { value: 'escritorio' },
    });
    fireEvent.change(document.getElementById('c-nombre'), {
      target: { value: 'Lámparas de Escritorio' },
    });
    fireEvent.submit(document.getElementById('form-categoria'));
    await esperarApi();

    expect(
      JSON.parse(
        llamadas(api, 'POST').find((c) => c.args[0].endsWith('/categorias')).args[1].body,
      ),
    ).toEqual({
      id: 'escritorio',
      nombre: 'Lámparas de Escritorio',
    });
  });

  it('renombra una categoría con PUT', async () => {
    const api = conSesion(ADMIN, { 'PUT /categorias/smart': (body) => [200, body] });
    renderConProveedores(<TablaCategorias />);

    fireEvent.click(screen.getByRole('button', { name: 'Editar Iluminación Smart' }));
    fireEvent.change(document.getElementById('c-nombre'), {
      target: { value: 'Smart Home' },
    });
    fireEvent.submit(document.getElementById('form-categoria'));
    await esperarApi();

    expect(JSON.parse(llamadas(api, 'PUT')[0].args[1].body).nombre).toBe('Smart Home');
  });
});

describe('CRUD de usuarios (administrador)', () => {
  function rutasUsuarios(extra = {}) {
    return { 'GET /usuarios': () => [200, USUARIOS], ...extra };
  }

  it('crea un vendedor con POST /usuarios', async () => {
    const api = conSesion(
      ADMIN,
      rutasUsuarios({ 'POST /usuarios': (body) => [201, { id: 'u9', ...body }] }),
    );
    renderConProveedores(<TablaUsuarios />);
    await esperarApi();

    fireEvent.click(screen.getByRole('button', { name: 'Nuevo usuario' }));
    fireEvent.change(document.getElementById('u-nombre'), { target: { value: 'Pedro' } });
    fireEvent.change(document.getElementById('u-correo'), {
      target: { value: 'pedro@duoc.cl' },
    });
    fireEvent.change(document.getElementById('u-tipoUsuario'), {
      target: { value: 'vendedor' },
    });
    fireEvent.change(document.getElementById('u-password'), {
      target: { value: 'clave1' },
    });
    fireEvent.submit(document.getElementById('form-usuario'));
    await esperarApi();

    const post = llamadas(api, 'POST').find((c) => c.args[0].endsWith('/usuarios'));
    expect(JSON.parse(post.args[1].body)).toEqual(
      jasmine.objectContaining({
        nombre: 'Pedro',
        correo: 'pedro@duoc.cl',
        tipoUsuario: 'vendedor',
        password: 'clave1',
      }),
    );
  });

  it('al editar sin escribir contraseña la manda como null (no se cambia)', async () => {
    const api = conSesion(
      ADMIN,
      rutasUsuarios({ 'PUT /usuarios/*': (body) => [200, body] }),
    );
    renderConProveedores(<TablaUsuarios />);
    await esperarApi();

    fireEvent.click(screen.getByRole('button', { name: 'Editar Camila' }));
    fireEvent.change(document.getElementById('u-comuna'), { target: { value: 'Ñuñoa' } });
    fireEvent.submit(document.getElementById('form-usuario'));
    await esperarApi();

    const cuerpo = JSON.parse(llamadas(api, 'PUT')[0].args[1].body);
    expect(cuerpo.comuna).toBe('Ñuñoa');
    expect(cuerpo.password).toBeNull();
  });

  it('el administrador no puede eliminarse ni cambiarse el perfil a sí mismo', async () => {
    conSesion(ADMIN, rutasUsuarios());
    renderConProveedores(<TablaUsuarios />);
    await esperarApi();

    expect(screen.getByRole('button', { name: 'Eliminar Abraham' }).disabled).toBeTrue();
    fireEvent.click(screen.getByRole('button', { name: 'Editar Abraham' }));
    expect(document.getElementById('u-tipoUsuario').disabled).toBeTrue();
  });

  it('elimina otro usuario tras confirmar', async () => {
    const api = conSesion(ADMIN, rutasUsuarios({ 'DELETE /usuarios/*': () => [204] }));
    renderConProveedores(<TablaUsuarios />);
    await esperarApi();

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar Camila' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sí' }));
    await esperarApi();

    expect(llamadas(api, 'DELETE')[0].args[0]).toMatch(/\/usuarios\/u3$/);
  });
});
