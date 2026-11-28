import { Link, useLocation } from 'react-router-dom';
import useDatos from '../useDatos';
import { formatCLP } from '../formato';
import { Cargando } from '../sesion';
import Banner from './Banner';
import EstadoOrden from './EstadoOrden';
import { formatFecha, numeroOrden } from '../ordenes';

// Historial de compras del usuario con sesión (GET /ordenes/mias).
export default function MisPedidos() {
  const { datos: ordenes, cargando, error, recargar } = useDatos('/ordenes/mias');
  const nueva = useLocation().state?.nueva;

  return (
    <>
      <Banner
        titulo="Mis pedidos"
        imagen="/img/adorno 2.jpg"
        texto="Revisa el estado de tus compras en Lumina Home."
      />
      <div className="container mb-5">
        {cargando && <Cargando texto="Cargando tus pedidos..." />}

        {error && (
          <div
            className="alert alert-danger d-flex justify-content-between align-items-center"
            role="alert"
          >
            {error}
            <button
              type="button"
              className="btn btn-sm btn-outline-danger"
              onClick={recargar}
            >
              Reintentar
            </button>
          </div>
        )}

        {ordenes?.length === 0 && (
          <div className="card border-0 shadow-sm text-center py-5">
            <i
              className="bi bi-receipt display-3 text-body-secondary"
              aria-hidden="true"
            />
            <p className="lead mt-3">Aún no tienes pedidos.</p>
            <div>
              <Link className="btn btn-primary" to="/productos">
                Ir a productos
              </Link>
            </div>
          </div>
        )}

        <div className="d-grid gap-3">
          {ordenes?.map((orden) => (
            <article
              key={orden.id}
              className={`card border-0 shadow-sm${orden.id === nueva ? ' border-start border-4 border-success' : ''}`}
            >
              <div className="card-body p-4">
                <div className="d-flex flex-wrap justify-content-between gap-2 mb-3">
                  <div>
                    <h2 className="h6 mb-1">
                      Pedido {numeroOrden(orden.id)}
                      {orden.id === nueva && (
                        <span className="badge text-bg-success ms-2">Nuevo</span>
                      )}
                    </h2>
                    <small className="text-body-secondary">
                      {formatFecha(orden.fecha)}
                    </small>
                  </div>
                  <EstadoOrden estado={orden.estado} />
                </div>
                <ul className="list-unstyled small mb-3">
                  {orden.items.map((item) => (
                    <li
                      key={item.codigo}
                      className="d-flex justify-content-between py-1 border-bottom"
                    >
                      <span>
                        {item.cantidad} × {item.nombre}
                      </span>
                      <span>{formatCLP(item.precio * item.cantidad)}</span>
                    </li>
                  ))}
                </ul>
                <div className="d-flex justify-content-between fw-bold">
                  <span>Total</span>
                  <span>{formatCLP(orden.total)}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </>
  );
}
