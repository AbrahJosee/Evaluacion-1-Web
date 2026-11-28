import { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import { CatalogoContext } from './contextos';

// Productos y categorías vienen del backend (GET /productos y /categorias, públicos).
// Se cargan una vez para toda la app y se recargan después de una compra o de editar el catálogo.
// `inicial` permite entregar los datos directamente (lo usan los tests).
export function CatalogoProvider({ inicial, children }) {
  const [estado, setEstado] = useState(() =>
    inicial
      ? { ...inicial, cargando: false, error: null }
      : { productos: [], categorias: [], cargando: true, error: null },
  );

  const recargar = useCallback(async () => {
    try {
      const [productos, categorias] = await Promise.all([
        api('/productos'),
        api('/categorias'),
      ]);
      setEstado({ productos, categorias, cargando: false, error: null });
    } catch (error) {
      setEstado((actual) => ({ ...actual, cargando: false, error: error.message }));
    }
  }, []);

  useEffect(() => {
    if (!inicial) recargar();
    // Solo al montar: `inicial` no cambia durante la vida del componente.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <CatalogoContext.Provider value={{ ...estado, recargar }}>
      {children}
    </CatalogoContext.Provider>
  );
}
