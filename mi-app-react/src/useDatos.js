import { useCallback, useEffect, useState } from 'react';
import { api } from './api';

// Carga una ruta privada de la API y expone { datos, cargando, error, recargar }.
export default function useDatos(ruta) {
  const [estado, setEstado] = useState({ datos: null, cargando: true, error: null });
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let vigente = true; // evita actualizar un componente que ya se desmontó
    api(ruta, { auth: true }).then(
      (datos) => vigente && setEstado({ datos, cargando: false, error: null }),
      (error) =>
        vigente && setEstado({ datos: null, cargando: false, error: error.message }),
    );
    return () => {
      vigente = false;
    };
  }, [ruta, intento]);

  const recargar = useCallback(() => {
    setEstado((actual) => ({ ...actual, cargando: true, error: null }));
    setIntento((n) => n + 1);
  }, []);

  return { ...estado, recargar };
}
