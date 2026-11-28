import { useState } from 'react';
import { api } from '../api';
import { useCatalogo } from '../contextos';
import Modal, { CampoPanel, ErrorCarga } from './Modal';

// CRUD de categorías (solo administrador).
export default function TablaCategorias() {
  const { productos, categorias, error, recargar } = useCatalogo();
  const [form, setForm] = useState(null); // { id, nombre, nuevo }
  const [mensaje, setMensaje] = useState('');

  async function guardar(event) {
    event.preventDefault();
    setMensaje('');
    try {
      await api(form.nuevo ? '/categorias' : `/categorias/${form.id}`, {
        method: form.nuevo ? 'POST' : 'PUT',
        auth: true,
        body: { id: form.id, nombre: form.nombre },
      });
      setForm(null);
      await recargar();
    } catch (e) {
      setMensaje(e.message);
    }
  }

  async function eliminar(id) {
    setMensaje('');
    try {
      await api(`/categorias/${id}`, { method: 'DELETE', auth: true });
      await recargar();
    } catch (e) {
      setMensaje(e.message);
    }
  }

  return (
    <div className="card border-0 shadow-sm">
      <div className="card-header bg-white d-flex justify-content-between align-items-center py-3">
        <h2 className="h6 mb-0">{categorias.length} categorías</h2>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setMensaje('');
            setForm({ id: '', nombre: '', nuevo: true });
          }}
        >
          <i className="bi bi-plus-lg me-1" aria-hidden="true" />
          Nueva categoría
        </button>
      </div>
      {mensaje && !form && (
        <div className="alert alert-danger m-3 mb-0" role="alert">
          {mensaje}
        </div>
      )}
      {error && <ErrorCarga error={error} onReintentar={recargar} />}
      <div className="table-responsive">
        <table className="table table-hover align-middle mb-0 admin-table">
          <thead>
            <tr>
              <th scope="col">Id</th>
              <th scope="col">Nombre</th>
              <th scope="col">Productos</th>
              <th scope="col" className="text-end">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody>
            {categorias.map((c) => {
              const cantidad = productos.filter((p) => p.categoria === c.id).length;
              return (
                <tr key={c.id}>
                  <td>
                    <code>{c.id}</code>
                  </td>
                  <td>{c.nombre}</td>
                  <td>{cantidad}</td>
                  <td className="text-end text-nowrap">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-primary"
                      aria-label={`Editar ${c.nombre}`}
                      onClick={() => {
                        setMensaje('');
                        setForm({ ...c, nuevo: false });
                      }}
                    >
                      <i className="bi bi-pencil" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger ms-1"
                      aria-label={`Eliminar ${c.nombre}`}
                      disabled={cantidad > 0}
                      title={cantidad > 0 ? 'Tiene productos asociados' : undefined}
                      onClick={() => eliminar(c.id)}
                    >
                      <i className="bi bi-trash" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {form && (
        <Modal
          titulo={form.nuevo ? 'Nueva categoría' : `Editar ${form.id}`}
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
              <button type="submit" form="form-categoria" className="btn btn-primary">
                Guardar
              </button>
            </>
          }
        >
          <form id="form-categoria" onSubmit={guardar}>
            {mensaje && (
              <div className="alert alert-danger py-2" role="alert">
                {mensaje}
              </div>
            )}
            <CampoPanel etiqueta="Id (minúsculas, números y guiones)" id="c-id">
              <input
                id="c-id"
                className="form-control"
                required
                pattern="[a-z0-9-]+"
                disabled={!form.nuevo}
                value={form.id}
                onChange={(e) => setForm({ ...form, id: e.target.value })}
              />
            </CampoPanel>
            <CampoPanel etiqueta="Nombre" id="c-nombre">
              <input
                id="c-nombre"
                className="form-control"
                required
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              />
            </CampoPanel>
          </form>
        </Modal>
      )}
    </div>
  );
}
