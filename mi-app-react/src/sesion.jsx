import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import {
  EVENTO_SESION_EXPIRADA,
  login,
  logout,
  renovarSesion,
  sesionGuardada,
} from './api';
import { SesionContext, useSesion } from './contextos';

// Estado de autenticación compartido por toda la app (tienda y panel).
export function SesionProvider({ children }) {
  // Al recargar la página se muestra al usuario guardado de inmediato y, en paralelo, se valida
  // la sesión contra el backend renovando los tokens.
  const [usuario, setUsuario] = useState(() => sesionGuardada()?.usuario ?? null);
  const [verificando, setVerificando] = useState(() => Boolean(sesionGuardada()));

  useEffect(() => {
    const alExpirar = () => setUsuario(null);
    window.addEventListener(EVENTO_SESION_EXPIRADA, alExpirar);

    if (sesionGuardada()) {
      renovarSesion()
        .then((sesion) => setUsuario(sesion.usuario))
        .catch(() => {})
        .finally(() => setVerificando(false));
    }
    return () => window.removeEventListener(EVENTO_SESION_EXPIRADA, alExpirar);
  }, []);

  async function iniciarSesion(correo, password) {
    const nuevo = await login(correo, password);
    setUsuario(nuevo);
    return nuevo;
  }

  async function cerrarSesion() {
    await logout();
    setUsuario(null);
  }

  function tieneRol(...roles) {
    return Boolean(usuario) && roles.includes(usuario.tipoUsuario);
  }

  return (
    <SesionContext.Provider
      value={{ usuario, verificando, iniciarSesion, cerrarSesion, tieneRol }}
    >
      {children}
    </SesionContext.Provider>
  );
}

export function Cargando({ texto = 'Cargando...' }) {
  return (
    <div
      className="d-flex justify-content-center align-items-center gap-2 py-5 text-body-secondary"
      role="status"
    >
      <span className="spinner-border spinner-border-sm" aria-hidden="true" />
      {texto}
    </div>
  );
}

// Protege una ruta de la tienda: sin sesión manda al login (y vuelve después);
// con un rol no permitido manda al inicio.
export function RutaPrivada({ roles, children }) {
  const { usuario, verificando } = useSesion();
  const { pathname } = useLocation();

  if (verificando) return <Cargando texto="Verificando sesión..." />;
  if (!usuario) return <Navigate to="/login" replace state={{ desde: pathname }} />;
  if (roles && !roles.includes(usuario.tipoUsuario)) return <Navigate to="/" replace />;
  return children;
}
