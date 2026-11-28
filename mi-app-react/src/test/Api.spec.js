import { _olvidarAccessToken, api, login, renovarSesion } from '../api';
import { CLIENTE, reiniciarSesion, respuesta, sesion } from './utils';

describe('Cliente de la API (api.js)', () => {
  afterEach(() => {
    reiniciarSesion();
  });

  it('traduce el ProblemDetail del backend a un ApiError con status y mensaje', async () => {
    spyOn(window, 'fetch').and.returnValue(
      respuesta(404, { status: 404, detail: 'Producto no encontrado' }),
    );

    await expectAsync(api('/productos/XXX')).toBeRejectedWith(
      jasmine.objectContaining({ status: 404, message: 'Producto no encontrado' }),
    );
  });

  it('tras una recarga pide un access token con el refresh token antes de llamar', async () => {
    sessionStorage.setItem('lumina_sesion', JSON.stringify(sesion(CLIENTE)));
    const fetch = spyOn(window, 'fetch').and.callFake((url) =>
      url.endsWith('/auth/refresh')
        ? respuesta(200, sesion(CLIENTE, 2))
        : respuesta(200, []),
    );

    await api('/ordenes/mias', { auth: true });

    const [refresh, mias] = fetch.calls.all();
    expect(JSON.parse(refresh.args[1].body)).toEqual({ refreshToken: 'refresh-1' });
    expect(mias.args[1].headers.Authorization).toBe('Bearer access-2');
    // El refresh token rotado queda guardado.
    expect(JSON.parse(sessionStorage.getItem('lumina_sesion')).refreshToken).toBe(
      'refresh-2',
    );
  });

  it('si el access token venció (401), lo renueva una vez y reintenta', async () => {
    spyOn(window, 'fetch').and.returnValues(
      respuesta(200, sesion(CLIENTE)), // login
      respuesta(401, { detail: 'Token expirado' }), // primera llamada
      respuesta(200, sesion(CLIENTE, 2)), // refresh
      respuesta(200, [{ id: 'o1' }]), // reintento
    );
    await login(CLIENTE.correo, 'cliente123');

    const ordenes = await api('/ordenes/mias', { auth: true });

    expect(ordenes).toEqual([{ id: 'o1' }]);
    expect(window.fetch.calls.argsFor(3)[1].headers.Authorization).toBe(
      'Bearer access-2',
    );
  });

  it('varias llamadas simultáneas comparten una sola renovación', async () => {
    sessionStorage.setItem('lumina_sesion', JSON.stringify(sesion(CLIENTE)));
    _olvidarAccessToken();
    const fetch = spyOn(window, 'fetch').and.callFake((url) =>
      url.endsWith('/auth/refresh')
        ? respuesta(200, sesion(CLIENTE, 2))
        : respuesta(200, []),
    );

    await Promise.all([
      api('/ordenes/mias', { auth: true }),
      api('/ordenes/mias', { auth: true }),
    ]);

    const refreshes = fetch.calls
      .all()
      .filter((c) => c.args[0].endsWith('/auth/refresh'));
    expect(refreshes.length).toBe(1);
  });

  it('un 401 en el refresh cierra la sesión y avisa con un evento', async () => {
    sessionStorage.setItem('lumina_sesion', JSON.stringify(sesion(CLIENTE)));
    spyOn(window, 'fetch').and.returnValue(
      respuesta(401, { detail: 'Refresh token inválido' }),
    );
    const alExpirar = jasmine.createSpy('alExpirar');
    window.addEventListener('lumina:sesion-expirada', alExpirar);

    await expectAsync(renovarSesion()).toBeRejected();

    window.removeEventListener('lumina:sesion-expirada', alExpirar);
    expect(alExpirar).toHaveBeenCalled();
    expect(sessionStorage.getItem('lumina_sesion')).toBeNull();
  });

  it('si el servidor no responde, conserva la sesión guardada', async () => {
    sessionStorage.setItem('lumina_sesion', JSON.stringify(sesion(CLIENTE)));
    spyOn(window, 'fetch').and.returnValue(
      Promise.reject(new TypeError('Failed to fetch')),
    );

    await expectAsync(renovarSesion()).toBeRejectedWith(
      jasmine.objectContaining({ status: 0 }),
    );

    expect(sessionStorage.getItem('lumina_sesion')).not.toBeNull();
  });
});
