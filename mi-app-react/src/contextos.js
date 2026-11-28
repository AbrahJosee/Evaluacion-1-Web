import { createContext, useContext } from 'react';

// Contextos de la app. Los proveedores están en sesion.jsx y catalogo.jsx.
export const SesionContext = createContext(null);
export const CatalogoContext = createContext(null);

export function useSesion() {
  return useContext(SesionContext);
}

export function useCatalogo() {
  return useContext(CatalogoContext);
}

export function nombreCategoria(categorias, id) {
  return categorias.find((c) => c.id === id)?.nombre ?? id;
}
