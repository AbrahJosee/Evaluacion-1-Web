export const ADMIN = 'administrador';
export const VENDEDOR = 'vendedor';

// Cada sección declara qué perfiles la ven. El vendedor solo tiene Productos y Órdenes,
// y en ambas solo lectura. El backend aplica las mismas reglas (SeguridadConfig).
export const SECCIONES = [
  { id: 'dashboard', titulo: 'Dashboard', icono: 'bi-speedometer2', roles: [ADMIN] },
  {
    id: 'productos',
    titulo: 'Productos',
    icono: 'bi-box-seam',
    roles: [ADMIN, VENDEDOR],
  },
  { id: 'ordenes', titulo: 'Órdenes', icono: 'bi-receipt', roles: [ADMIN, VENDEDOR] },
  { id: 'categorias', titulo: 'Categorías', icono: 'bi-tags', roles: [ADMIN] },
  { id: 'usuarios', titulo: 'Usuarios', icono: 'bi-people', roles: [ADMIN] },
];

export function seccionesDe(perfil) {
  return SECCIONES.filter((s) => s.roles.includes(perfil));
}
