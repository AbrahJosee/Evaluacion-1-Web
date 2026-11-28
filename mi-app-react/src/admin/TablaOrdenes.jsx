import { useState } from 'react';
import { api } from '../api';
import { useCatalogo } from '../contextos';
import { contiene, formatCLP } from '../formato';
import useDatos from '../useDatos';
import { Cargando } from '../sesion';
import EstadoOrden from '../components/EstadoOrden';
import { TRANSICIONES, formatFecha, numeroOrden } from '../ordenes';
import Modal, { Buscador, ErrorCarga } from './Modal';

// Lista y detalle de órdenes (administrador y vendedor). Solo el administrador cambia el estado.
export default function TablaOrdenes({ editable }) {
  const { datos: ordenes, cargando, error, recargar } = useDatos('/ordenes');
  const { recargar: recargarCatalogo } = useCatalogo();
  const [busqueda, setBusqueda] = useState('');
  const [detalle, setDetalle] = useState(null);
  const [mensaje, setMensaje] = useState('');

  const visibles = (ordenes ?? []).filter((o) =>
    contiene(`${o.id} ${o.correo} ${o.estado}`, busqueda),
  );

  async function cambiarEstado(orden, estado) {
    setMensaje('');
    try {
      const actualizada = await api(`/ordenes/${orden.id}/estado`, {
        method: 'PUT',
        auth: true,
        body: { estado },
      });
      setDetalle(actualizada);
      await recargar();
      // Cancelar devuelve el stock: el catálogo cambia.
      if (estado === 'cancelada') recargarCatalogo();
    } catch (e) {
      setMensaje(e.message);
    }
  }

  return (
    <div className="card border-0 shadow-sm">
      <div className="card-header bg-white d-flex flex-wrap gap-2 justify-content-between align-items-center py-3">
        <h2 className="h6 mb-0">{visibles.length} órdenes</h2>
        <Buscador
          valor={busqueda}
          onCambiar={setBusqueda}
          placeholder="Buscar por cliente o estado..."
          etiqueta="Buscar órdenes"
        />
      </div>
      {error && <ErrorCarga error={error} onReintentar={recargar} />}
      {cargando ? (
        <Cargando texto="Cargando órdenes..." />
      ) : (
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 admin-table">
            <thead>
              <tr>
                <th scope="col">Orden</th>
                <th scope="col">Cliente</th>
                <th scope="col">Fecha</th>
                <th scope="col">Total</th>
                <th scope="col">Estado</th>
                <th scope="col" className="text-end">
                  Detalle
                </th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((o) => (
                <tr key={o.id}>
                  <td className="fw-semibold">{numeroOrden(o.id)}</td>
                  <td>{o.correo}</td>
                  <td className="small">{formatFecha(o.fecha)}</td>
                  <td>{formatCLP(o.total)}</td>
                  <td>
                    <EstadoOrden estado={o.estado} />
                  </td>
                  <td className="text-end">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-dark"
                      aria-label={`Ver orden ${numeroOrden(o.id)}`}
                      onClick={() => {
                        setMensaje('');
                        setDetalle(o);
                      }}
                    >
                      <i className="bi bi-eye" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
              {visibles.length === 0 && (
                <tr>
                  <td colSpan="6" className="text-center text-body-secondary py-4">
                    No hay órdenes.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {detalle && (
        <Modal
          titulo={`Orden ${numeroOrden(detalle.id)}`}
          onCerrar={() => setDetalle(null)}
          ancho="modal-lg"
        >
          <div className="d-flex flex-wrap justify-content-between gap-2 mb-3">
            <div>
              <div className="small text-body-secondary">Cliente</div>
              {detalle.correo}
            </div>
            <div>
              <div className="small text-body-secondary">Fecha</div>
              {formatFecha(detalle.fecha)}
            </div>
            <div>
              <div className="small text-body-secondary">Estado</div>
              <EstadoOrden estado={detalle.estado} />
            </div>
          </div>
          <table className="table table-sm">
            <thead>
              <tr>
                <th scope="col">Producto</th>
                <th scope="col" className="text-end">
                  Cantidad
                </th>
                <th scope="col" className="text-end">
                  Precio
                </th>
                <th scope="col" className="text-end">
                  Subtotal
                </th>
              </tr>
            </thead>
            <tbody>
              {detalle.items.map((item) => (
                <tr key={item.codigo}>
                  <td>
                    {item.nombre}{' '}
                    <small className="text-body-secondary">({item.codigo})</small>
                  </td>
                  <td className="text-end">{item.cantidad}</td>
                  <td className="text-end">{formatCLP(item.precio)}</td>
                  <td className="text-end">{formatCLP(item.precio * item.cantidad)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="fw-bold">
                <td colSpan="3">Total</td>
                <td className="text-end">{formatCLP(detalle.total)}</td>
              </tr>
            </tfoot>
          </table>

          {mensaje && (
            <div className="alert alert-danger py-2" role="alert">
              {mensaje}
            </div>
          )}
          {editable && TRANSICIONES[detalle.estado]?.length > 0 && (
            <div className="d-flex flex-wrap align-items-center gap-2">
              <span className="small text-body-secondary">Cambiar estado a:</span>
              {TRANSICIONES[detalle.estado].map((estado) => (
                <button
                  key={estado}
                  type="button"
                  className={`btn btn-sm text-capitalize ${estado === 'cancelada' ? 'btn-outline-danger' : 'btn-primary'}`}
                  onClick={() => cambiarEstado(detalle, estado)}
                >
                  {estado}
                </button>
              ))}
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
