import { useState } from 'react';
import { api } from '../api';
import { contiene } from '../formato';
import useDatos from '../useDatos';
import { Cargando } from '../sesion';
import { useSesion } from '../contextos';
import Modal, { Buscador, CampoPanel, ErrorCarga } from './Modal';

const PERFILES = {
  administrador: 'text-bg-primary',
  vendedor: 'text-bg-info',
  cliente: 'text-bg-secondary',
};

const VACIO = {
  run: '',
  nombre: '',
  apellidos: '',
  correo: '',
  password: '',
  fechaNacimiento: '',
  tipoUsuario: 'cliente',
  region: '',
  comuna: '',
  direccion: '',
};

const CAMPOS = [
  ['run', 'RUN (sin puntos ni guion)', 'text'],
  ['nombre', 'Nombre', 'text'],
  ['apellidos', 'Apellidos', 'text'],
  ['correo', 'Correo', 'email'],
  ['fechaNacimiento', 'Fecha de nacimiento', 'date'],
  ['region', 'Región', 'text'],
  ['comuna', 'Comuna', 'text'],
  ['direccion', 'Dirección', 'text'],
];

// CRUD de usuarios (solo administrador). La contraseña nunca viaja de vuelta desde el backend.
export default function TablaUsuarios() {
  const { datos: usuarios, cargando, error, recargar } = useDatos('/usuarios');
  const { usuario: yo } = useSesion();
  const [busqueda, setBusqueda] = useState('');
  const [form, setForm] = useState(null); // { datos, nuevo }
  const [eliminando, setEliminando] = useState(null);
  const [mensaje, setMensaje] = useState('');

  const visibles = (usuarios ?? []).filter((u) =>
    contiene(`${u.nombre} ${u.apellidos ?? ''} ${u.correo} ${u.run ?? ''}`, busqueda),
  );

  function cambiar(campo, valor) {
    setForm((actual) => ({ ...actual, datos: { ...actual.datos, [campo]: valor } }));
  }

  async function guardar(event) {
    event.preventDefault();
    setMensaje('');
    const { datos, nuevo } = form;
    // Al editar, una contraseña vacía significa "no cambiarla".
    const cuerpo = { ...datos, run: datos.run || null, password: datos.password || null };
    try {
      await api(nuevo ? '/usuarios' : `/usuarios/${datos.id}`, {
        method: nuevo ? 'POST' : 'PUT',
        auth: true,
        body: cuerpo,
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
      await api(`/usuarios/${id}`, { method: 'DELETE', auth: true });
      setEliminando(null);
      await recargar();
    } catch (e) {
      setMensaje(e.message);
    }
  }

  return (
    <div className="card border-0 shadow-sm">
      <div className="card-header bg-white d-flex flex-wrap gap-2 justify-content-between align-items-center py-3">
        <h2 className="h6 mb-0">{visibles.length} usuarios</h2>
        <div className="d-flex flex-wrap gap-2">
          <Buscador
            valor={busqueda}
            onCambiar={setBusqueda}
            placeholder="Buscar por nombre, correo o RUN..."
            etiqueta="Buscar usuarios"
          />
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setMensaje('');
              setForm({ datos: { ...VACIO }, nuevo: true });
            }}
          >
            <i className="bi bi-person-plus me-1" aria-hidden="true" />
            Nuevo usuario
          </button>
        </div>
      </div>
      {mensaje && !form && (
        <div className="alert alert-danger m-3 mb-0" role="alert">
          {mensaje}
        </div>
      )}
      {error && <ErrorCarga error={error} onReintentar={recargar} />}
      {cargando ? (
        <Cargando texto="Cargando usuarios..." />
      ) : (
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 admin-table">
            <thead>
              <tr>
                <th scope="col">Usuario</th>
                <th scope="col">RUN</th>
                <th scope="col">Ubicación</th>
                <th scope="col">Perfil</th>
                <th scope="col" className="text-end">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="d-flex align-items-center gap-3">
                      <span className="avatar" aria-hidden="true">
                        {u.nombre?.[0]}
                        {u.apellidos?.[0]}
                      </span>
                      <div>
                        <strong className="d-block">
                          {u.nombre} {u.apellidos}
                        </strong>
                        <small className="text-body-secondary">{u.correo}</small>
                      </div>
                    </div>
                  </td>
                  <td>{u.run}</td>
                  <td>{[u.comuna, u.region].filter(Boolean).join(', ')}</td>
                  <td>
                    <span className={`badge rounded-pill ${PERFILES[u.tipoUsuario]}`}>
                      {u.tipoUsuario}
                    </span>
                  </td>
                  <td className="text-end text-nowrap">
                    {eliminando === u.id ? (
                      <>
                        <span className="small me-2">¿Eliminar?</span>
                        <button
                          type="button"
                          className="btn btn-sm btn-danger me-1"
                          onClick={() => eliminar(u.id)}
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
                          className="btn btn-sm btn-outline-primary"
                          aria-label={`Editar ${u.nombre}`}
                          onClick={() => {
                            setMensaje('');
                            setForm({
                              datos: { ...VACIO, ...u, password: '' },
                              nuevo: false,
                            });
                          }}
                        >
                          <i className="bi bi-pencil" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger ms-1"
                          aria-label={`Eliminar ${u.nombre}`}
                          disabled={u.correo === yo?.correo}
                          onClick={() => setEliminando(u.id)}
                        >
                          <i className="bi bi-trash" aria-hidden="true" />
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {form && (
        <Modal
          titulo={form.nuevo ? 'Nuevo usuario' : `Editar ${form.datos.nombre}`}
          onCerrar={() => setForm(null)}
          ancho="modal-lg"
          pie={
            <>
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => setForm(null)}
              >
                Cancelar
              </button>
              <button type="submit" form="form-usuario" className="btn btn-primary">
                Guardar
              </button>
            </>
          }
        >
          <form id="form-usuario" onSubmit={guardar}>
            {mensaje && (
              <div className="alert alert-danger py-2" role="alert">
                {mensaje}
              </div>
            )}
            <div className="row g-2">
              {CAMPOS.map(([campo, etiqueta, tipo]) => (
                <div className="col-md-6" key={campo}>
                  <CampoPanel etiqueta={etiqueta} id={`u-${campo}`}>
                    <input
                      id={`u-${campo}`}
                      type={tipo}
                      className="form-control"
                      required={['nombre', 'correo'].includes(campo)}
                      value={form.datos[campo] ?? ''}
                      onChange={(e) => cambiar(campo, e.target.value)}
                    />
                  </CampoPanel>
                </div>
              ))}
              <div className="col-md-6">
                <CampoPanel etiqueta="Perfil" id="u-tipoUsuario">
                  <select
                    id="u-tipoUsuario"
                    className="form-select"
                    value={form.datos.tipoUsuario}
                    disabled={!form.nuevo && form.datos.correo === yo?.correo}
                    onChange={(e) => cambiar('tipoUsuario', e.target.value)}
                  >
                    {Object.keys(PERFILES).map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </CampoPanel>
              </div>
              <div className="col-md-6">
                <CampoPanel
                  etiqueta={
                    form.nuevo
                      ? 'Contraseña (4 a 10 caracteres)'
                      : 'Nueva contraseña (opcional)'
                  }
                  id="u-password"
                >
                  <input
                    id="u-password"
                    type="password"
                    className="form-control"
                    minLength={4}
                    maxLength={10}
                    required={form.nuevo}
                    autoComplete="new-password"
                    value={form.datos.password}
                    onChange={(e) => cambiar('password', e.target.value)}
                  />
                </CampoPanel>
              </div>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
