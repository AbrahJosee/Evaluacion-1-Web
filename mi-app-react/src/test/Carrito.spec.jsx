import { screen, cleanup, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { render } from '@testing-library/react';
import {
  CLIENTE,
  Proveedores,
  esperarApi,
  reiniciarSesion,
  renderConRouter,
  sesion,
  simularApi,
} from './utils';
import Carrito from '../components/Carrito';

const CARRITO = [
  { codigo: 'LMP-001', cantidad: 2 },
  { codigo: 'SMT-003', cantidad: 1 },
];

describe('Componente Carrito', () => {
  afterEach(() => {
    cleanup();
  });

  it('muestra un mensaje cuando el carrito está vacío', () => {
    renderConRouter(<Carrito carrito={[]} onCambiar={() => {}} avisar={() => {}} />);

    expect(screen.getByText('Tu carrito está vacío.')).toBeTruthy();
  });

  it('calcula el subtotal y el total multiplicando precio por cantidad', () => {
    const { container } = renderConRouter(
      <Carrito carrito={CARRITO} onCambiar={() => {}} avisar={() => {}} />,
    );

    expect(container.querySelector('.resumen-subtotal').textContent).toBe('$101.970');
    expect(container.querySelector('.resumen-total').textContent).toBe('$101.970');
  });

  it('elimina una línea llamando a onCambiar con cantidad 0', () => {
    const onCambiar = jasmine.createSpy('onCambiar');
    renderConRouter(
      <Carrito carrito={CARRITO} onCambiar={onCambiar} avisar={() => {}} />,
    );

    fireEvent.click(screen.getAllByRole('button', { name: 'Eliminar' })[0]);

    expect(onCambiar).toHaveBeenCalledWith('LMP-001', 0);
  });

  it('no permite sumar más unidades que el stock disponible', () => {
    const onCambiar = jasmine.createSpy('onCambiar');
    renderConRouter(
      <Carrito
        carrito={[{ codigo: 'LMP-003', cantidad: 3 }]}
        onCambiar={onCambiar}
        avisar={() => {}}
      />,
    );

    fireEvent.click(
      screen.getByRole('button', { name: 'Sumar Araña Moderna Cristal Line' }),
    );

    expect(onCambiar).toHaveBeenCalledWith('LMP-003', 3);
  });

  it('indica cuánto falta para el despacho gratis y cuándo se alcanza', () => {
    const { rerender } = renderConRouter(
      <Carrito
        carrito={[{ codigo: 'SMT-003', cantidad: 1 }]}
        onCambiar={() => {}}
        avisar={() => {}}
      />,
    );
    expect(screen.getByText('$40.010')).toBeTruthy();
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('20');

    rerender(<Carrito carrito={CARRITO} onCambiar={() => {}} avisar={() => {}} />);

    expect(screen.getByText('despacho gratis')).toBeTruthy();
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('100');
  });

  function renderCarritoConRutas(props) {
    return render(
      <MemoryRouter initialEntries={['/carrito']}>
        <Proveedores>
          <Routes>
            <Route
              path="/carrito"
              element={<Carrito carrito={CARRITO} onCambiar={() => {}} {...props} />}
            />
            <Route path="/login" element={<p>Pantalla de login</p>} />
            <Route path="/mis-pedidos" element={<p>Mis pedidos</p>} />
          </Routes>
        </Proveedores>
      </MemoryRouter>,
    );
  }

  it('sin sesión pide iniciar sesión antes de pagar', () => {
    const avisar = jasmine.createSpy('avisar');
    renderCarritoConRutas({ avisar, onVaciar: () => {} });

    fireEvent.click(screen.getByRole('button', { name: 'Inicia sesión para pagar' }));

    expect(avisar).toHaveBeenCalledWith('Inicia sesión para completar tu compra');
    expect(screen.getByText('Pantalla de login')).toBeTruthy();
  });

  describe('con sesión iniciada', () => {
    beforeEach(() => {
      sessionStorage.setItem('lumina_sesion', JSON.stringify(sesion(CLIENTE)));
    });

    afterEach(() => {
      reiniciarSesion();
    });

    it('al pagar crea la orden con código y cantidad, vacía el carrito y va a Mis pedidos', async () => {
      const api = simularApi({
        'POST /auth/refresh': () => [200, sesion(CLIENTE, 2)],
        'POST /ordenes': (body) => [
          201,
          { id: 'o1', items: body, total: 1, estado: 'pendiente' },
        ],
      });
      const avisar = jasmine.createSpy('avisar');
      const onVaciar = jasmine.createSpy('onVaciar');
      renderCarritoConRutas({ avisar, onVaciar });
      await esperarApi();

      fireEvent.click(screen.getByRole('button', { name: 'Pagar' }));
      await esperarApi();

      const llamada = api.calls.all().find((c) => c.args[0].endsWith('/ordenes'));
      expect(JSON.parse(llamada.args[1].body)).toEqual([
        { codigo: 'LMP-001', cantidad: 2 },
        { codigo: 'SMT-003', cantidad: 1 },
      ]);
      expect(llamada.args[1].headers.Authorization).toBe('Bearer access-2');
      expect(onVaciar).toHaveBeenCalled();
      expect(avisar).toHaveBeenCalledWith('¡Gracias por tu compra!');
      expect(screen.getByText('Mis pedidos')).toBeTruthy();
    });

    it('muestra el error de stock que devuelve el backend y no vacía el carrito', async () => {
      simularApi({
        'POST /auth/refresh': () => [200, sesion(CLIENTE, 2)],
        'POST /ordenes': () => [
          409,
          { detail: 'Stock insuficiente de LMP-001 (quedan 1)' },
        ],
      });
      const onVaciar = jasmine.createSpy('onVaciar');
      renderCarritoConRutas({ avisar: () => {}, onVaciar });
      await esperarApi();

      fireEvent.click(screen.getByRole('button', { name: 'Pagar' }));
      await esperarApi();

      expect(screen.getByRole('alert').textContent).toContain(
        'Stock insuficiente de LMP-001',
      );
      expect(onVaciar).not.toHaveBeenCalled();
    });
  });

  it('sugiere productos que no están en el carrito y permite añadirlos', () => {
    const onAgregar = jasmine.createSpy('onAgregar');
    renderConRouter(
      <Carrito
        carrito={[{ codigo: 'LMP-001', cantidad: 1 }]}
        onCambiar={() => {}}
        onAgregar={onAgregar}
        avisar={() => {}}
      />,
    );

    const sugeridos = screen
      .getAllByRole('heading', { level: 3 })
      .map((h) => h.textContent);
    fireEvent.click(screen.getAllByRole('button', { name: 'Añadir' })[0]);

    expect(sugeridos.length).toBe(4);
    expect(sugeridos).not.toContain('Lámpara Colgante Nordic Oak');
    expect(onAgregar).toHaveBeenCalledWith('LMP-002', 1);
  });
});
