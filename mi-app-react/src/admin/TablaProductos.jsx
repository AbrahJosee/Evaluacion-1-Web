import { useState } from 'react';
import { api } from '../api';
import { nombreCategoria, useCatalogo } from '../contextos';
import { contiene, formatCLP } from '../formato';
import { Cargando } from '../sesion';
import Imagen from '../components/Imagen';
import Modal, { Buscador, CampoPanel, ErrorCarga } from './Modal';

const VACIO = {
  codigo: '',
  nombre: '',
  categoria: '',
  precio: 0,
  stock: 0,
  stockCritico: 0,
  descripcion: '',
  imagen: '',
};

// Administrador: crea, edita y elimina. Vendedor: solo lista y ve el detalle.
export default function TablaProductos({ editable }) {
  const { productos, categorias, cargando, error, recargar } = useCatalogo();
  const [busqueda, setBusqueda] = useState('');
  const [detalle, setDetalle] = useState(null);
  const [form, setForm] = useState(null); // { datos, nuevo }
  const [eliminando, setEliminando] = useState(null);
  const [mensaje, setMensaje] = useState('');
  const [guardando, setGuardando] = useState(false);

  const visibles = productos.filter((p) => contiene(`${p.nombre} ${p.codigo}`, busqueda));

  function cambiar(campo, valor) {
    setForm((actual) => ({ ...actual, datos: { ...actual.datos, [campo]: valor } }));
  }

  async function guardar(event) {
    event.preventDefault();
    setGuardando(true);
    setMensaje('');
    const { datos, nuevo } = form;
    const cuerpo = {
      ...datos,
      precio: Number(datos.precio),
      stock: Number(datos.stock),
      stockCritico: Number(datos.stockCritico),
    };
    try {
      await api(nuevo ? '/productos' : `/productos/${encodeURIComponent(datos.codigo)}`, {
        method: nuevo ? 'POST' : 'PUT',
        auth: true,
        body: cuerpo,
      });
      setForm(null);
      await recargar();
    } catch (e) {
      setMensaje(e.message);
    } finally {
      setGuardando(false);
    }
  }

  async function eliminar(codigo) {
    setMensaje('');
    try {
      await api(`/productos/${encodeURIComponent(codigo)}`, {
        method: 'DELETE',
        auth: true,
      });
      setEliminando(null);
      await recargar();
    } catch (e) {
      setMensaje(e.message);
    }
  }

  return (
    <div className="card border-0 shadow-sm">
      <div className="card-header bg-white d-flex flex-wrap gap-2 justify-content-between align-items-center py-3">
        <h2 className="h6 mb-0">{visibles.length} productos</h2>
        <div className="d-flex flex-wrap gap-2">
          <Buscador
            valor={busqueda}
            onCambiar={setBusqueda}
            placeholder="Buscar por nombre o código..."
            etiqueta="Buscar productos"
          />
          {editable && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setMensaje('');
                setForm({
                  datos: { ...VACIO, categoria: categorias[0]?.id ?? '' },
                  nuevo: true,
                });
              }}
            >
              <i className="bi bi-plus-lg me-1" aria-hidden="true" />
              Nuevo producto
            </button>
          )}
        </div>
      </div>

      {mensaje && !form && (
        <div className="alert alert-danger m-3 mb-0" role="alert">
          {mensaje}
        </div>
      )}
      {error && <ErrorCarga error={error} onReintentar={recargar} />}
      {cargando ? (
        <Cargando texto="Cargando productos..." />
      ) : (
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 admin-table">
            <thead>
              <tr>
                <th scope="col">Producto</th>
                <th scope="col">Categoría</th>
                <th scope="col">Precio</th>
                <th scope="col">Stock</th>
                <th scope="col" className="text-end">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((p) => (
                <tr key={p.codigo}>
                  <td>
                    <div className="d-flex align-items-center gap-3">
                      <Imagen
                        src={p.imagen}
                        alt={p.nombre}
                        className={`row-thumb tone-${p.categoria}`}
                      />
                      <div>
                        <strong className="d-block">{p.nombre}</strong>
                        <small className="text-body-secondary">{p.codigo}</small>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="badge text-bg-light border">
                      {nombreCategoria(categorias, p.categoria)}
                    </span>
                  </td>
                  <td>{formatCLP(p.precio)}</td>
                  <td>
                    <span
                      className={`badge rounded-pill ${p.stock <= p.stockCritico ? 'text-bg-danger' : 'text-bg-success'}`}
                    >
                      {p.stock} u.
                    </span>
                  </td>
                  <td className="text-end text-nowrap">
                    {eliminando === p.codigo ? (
                      <>
                        <span className="small me-2">¿Eliminar?</span>
                        <button
                          type="button"
                          className="btn btn-sm btn-danger me-1"
                          onClick={() => eliminar(p.codigo)}
                        >
                          Sí
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          onClick={() => setEliminando(null)}
                        >
                          No
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-dark"
                          aria-label={`Ver ${p.nombre}`}
                          onClick={() => setDetalle(p)}
                        >
                          <i className="bi bi-eye" aria-hidden="true" />
                        </button>
                        {editable && (
                          <>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-primary ms-1"
                              aria-label={`Editar ${p.nombre}`}
                              onClick={() => {
                                setMensaje('');
                                setForm({ datos: { ...VACIO, ...p }, nuevo: false });
                              }}
                            >
                              <i className="bi bi-pencil" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger ms-1"
                              aria-label={`Eliminar ${p.nombre}`}
                              onClick={() => setEliminando(p.codigo)}
                            >
                              <i className="bi bi-trash" aria-hidden="true" />
                            </button>
                          </>
                        )}
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {detalle && (
        <Modal titulo={detalle.nombre} onCerrar={() => setDetalle(null)}>
          <Imagen
            src={detalle.imagen}
            alt={detalle.nombre}
            className={`w-100 rounded mb-3 tone-${detalle.categoria}`}
          />
          <dl className="row mb-0">
            <dt className="col-5">Código</dt>
            <dd className="col-7">{detalle.codigo}</dd>
            <dt className="col-5">Categoría</dt>
            <dd className="col-7">{nombreCategoria(categorias, detalle.categoria)}</dd>
            <dt className="col-5">Precio</dt>
            <dd className="col-7">{formatCLP(detalle.precio)}</dd>
            <dt className="col-5">Stock</dt>
            <dd className="col-7">
              {detalle.stock} u. (crítico: {detalle.stockCritico})
            </dd>
            <dt className="col-12">Descripción</dt>
            <dd className="col-12">{detalle.descripcion}</dd>
          </dl>
        </Modal>
      )}

      {form && (
        <Modal
          titulo={form.nuevo ? 'Nuevo producto' : `Editar ${form.datos.codigo}`}
          onCerrar={() => setForm(null)}
          pie={
            <>
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => setForm(null)}
              >
                Cancelar
              </button>
              <button
                type="submit"
                form="form-producto"
                className="btn btn-primary"
                disabled={guardando}
              >
                Guardar
              </button>
            </>
          }
        >
          <form id="form-producto" onSubmit={guardar}>
            {mensaje && (
              <div className="alert alert-danger py-2" role="alert">
                {mensaje}
              </div>
            )}
            <CampoPanel etiqueta="Código" id="p-codigo">
              <input
                id="p-codigo"
                className="form-control"
                required
                disabled={!form.nuevo}
                value={form.datos.codigo}
                onChange={(e) => cambiar('codigo', e.target.value.toUpperCase())}
              />
            </CampoPanel>
            <CampoPanel etiqueta="Nombre" id="p-nombre">
              <input
                id="p-nombre"
                className="form-control"
                required
                maxLength={100}
                value={form.datos.nombre}
                onChange={(e) => cambiar('nombre', e.target.value)}
              />
            </CampoPanel>
            <CampoPanel etiqueta="Categoría" id="p-categoria">
              <select
                id="p-categoria"
                className="form-select"
                required
                value={form.datos.categoria}
                onChange={(e) => cambiar('categoria', e.target.value)}
              >
                {categorias.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
            </CampoPanel>
            <div className="row g-2">
              {[
                ['precio', 'Precio (CLP)'],
                ['stock', 'Stock'],
                ['stockCritico', 'Stock crítico'],
              ].map(([campo, etiqueta]) => (
                <div className="col-4" key={campo}>
                  <CampoPanel etiqueta={etiqueta} id={`p-${campo}`}>
                    <input
                      id={`p-${campo}`}
                      type="number"
                      min="0"
                      className="form-control"
                      required
                      value={form.datos[campo]}
                      onChange={(e) => cambiar(campo, e.target.value)}
                    />
                  </CampoPanel>
                </div>
              ))}
            </div>
            <CampoPanel etiqueta="Descripción" id="p-descripcion">
              <textarea
                id="p-descripcion"
                className="form-control"
                rows="3"
                maxLength={500}
                value={form.datos.descripcion}
                onChange={(e) => cambiar('descripcion', e.target.value)}
              />
            </CampoPanel>
            <CampoPanel etiqueta="Imagen (ruta)" id="p-imagen">
              <input
                id="p-imagen"
                className="form-control"
                placeholder="/img/techo 1.jpg"
                value={form.datos.imagen}
                onChange={(e) => cambiar('imagen', e.target.value)}
              />
            </CampoPanel>
          </form>
        </Modal>
      )}
    </div>
  );
}
