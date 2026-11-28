// Estados de una orden, compartidos por la tienda (Mis pedidos) y el panel (Órdenes).
export const ESTADOS = {
  pendiente: 'text-bg-warning',
  enviada: 'text-bg-info',
  entregada: 'text-bg-success',
  cancelada: 'text-bg-secondary',
};

// Mismo flujo que valida el backend (OrdenesService).
export const TRANSICIONES = {
  pendiente: ['enviada', 'cancelada'],
  enviada: ['entregada', 'cancelada'],
  entregada: [],
  cancelada: [],
};

export function formatFecha(iso) {
  return new Date(iso).toLocaleString('es-CL', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function numeroOrden(id) {
  return `#${String(id).slice(-6).toUpperCase()}`;
}
