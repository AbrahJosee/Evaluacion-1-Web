// Modal de Bootstrap controlado por React (sin depender del JS de Bootstrap).
export default function Modal({ titulo, onCerrar, children, pie, ancho = '' }) {
  return (
    <>
      <div
        className="modal d-block"
        tabIndex="-1"
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
      >
        <div className={`modal-dialog modal-dialog-scrollable ${ancho}`}>
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title h5">{titulo}</h2>
              <button
                type="button"
                className="btn-close"
                aria-label="Cerrar"
                onClick={onCerrar}
              />
            </div>
            <div className="modal-body">{children}</div>
            {pie && <div className="modal-footer">{pie}</div>}
          </div>
        </div>
      </div>
      <div className="modal-backdrop show" />
    </>
  );
}

// Campo de formulario simple para los modales del panel.
export function CampoPanel({ etiqueta, id, children }) {
  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label">
        {etiqueta}
      </label>
      {children}
    </div>
  );
}

export function Buscador({ valor, onCambiar, placeholder, etiqueta }) {
  return (
    <div className="input-group admin-search">
      <span className="input-group-text bg-white">
        <i className="bi bi-search" aria-hidden="true" />
      </span>
      <input
        type="search"
        className="form-control"
        placeholder={placeholder}
        aria-label={etiqueta}
        value={valor}
        onChange={(event) => onCambiar(event.target.value)}
      />
    </div>
  );
}

export function ErrorCarga({ error, onReintentar }) {
  return (
    <div
      className="alert alert-danger d-flex justify-content-between align-items-center m-3"
      role="alert"
    >
      {error}
      <button
        type="button"
        className="btn btn-sm btn-outline-danger"
        onClick={onReintentar}
      >
        Reintentar
      </button>
    </div>
  );
}
