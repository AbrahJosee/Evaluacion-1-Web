import { useState } from 'react';
import { useSesion } from '../contextos';
import useFormulario from '../useFormulario';
import { OBLIGATORIO, esCorreoValido } from '../validaciones';
import Campo, { Feedback } from './Campo';
import PanelAuth from './PanelAuth';

const INCORRECTO = 'Correo o contraseña incorrectos.';

function validar({ correo, password }) {
  return {
    correo: !correo.trim()
      ? OBLIGATORIO
      : !esCorreoValido(correo) && 'Ingresa un correo válido.',
    // El largo 4-10 se exige al crear la contraseña, no al ingresar: el backend decide si es correcta.
    password: !password && OBLIGATORIO,
  };
}

export default function Login({ onLogin }) {
  const { errores, setErrores, feedback, setFeedback, onBlur, onSubmit } =
    useFormulario(validar);
  const { iniciarSesion, cerrarSesion } = useSesion();
  const [enviando, setEnviando] = useState(false);

  // POST /auth/login: el backend revisa la contraseña con BCrypt y devuelve los tokens JWT.
  async function entrar({ correo, password }) {
    setEnviando(true);
    try {
      const usuario = await iniciarSesion(correo.trim(), password);
      if (onLogin(usuario) === false) {
        await cerrarSesion();
        setFeedback({ ok: false, texto: 'Tu perfil no tiene acceso a esta sección.' });
        return;
      }
      setFeedback({ ok: true, texto: 'Inicio de sesión correcto.' });
    } catch (error) {
      if (error.status === 401) {
        setErrores({ password: INCORRECTO });
        setFeedback({ ok: false, texto: INCORRECTO });
      } else {
        setFeedback({ ok: false, texto: error.message });
      }
    } finally {
      setEnviando(false);
    }
  }

  return (
    <PanelAuth
      imagen="/img/techo 2.jpg"
      titulo="Bienvenido de vuelta"
      texto="Ingresa para revisar tus pedidos y comprar más rápido."
      puntos={[
        'Seguimiento de tus compras',
        'Ofertas exclusivas',
        'Despacho a todo Chile',
      ]}
    >
      <div className="text-center mb-4">
        <span className="auth-icon">
          <i className="bi bi-lightbulb-fill" aria-hidden="true" />
        </span>
        <h1 className="h3 mt-3 mb-1">Inicio de sesión</h1>
        <p className="text-body-secondary small mb-0">
          Ingresa con tu cuenta de Lumina Home
        </p>
      </div>
      <form noValidate onBlur={onBlur} onSubmit={onSubmit(entrar)}>
        <Feedback feedback={feedback} />
        <Campo
          id="login-correo"
          name="correo"
          type="email"
          label="Correo"
          maxLength={100}
          placeholder="tunombre@gmail.com"
          autoComplete="username"
          error={errores.correo}
        />
        <Campo
          id="login-password"
          name="password"
          type="password"
          label="Contraseña"
          placeholder="4 a 10 caracteres"
          autoComplete="current-password"
          error={errores.password}
        />
        <button
          type="submit"
          className="btn btn-primary btn-lg w-100"
          disabled={enviando}
        >
          {enviando && (
            <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
          )}
          Iniciar sesión
        </button>
        <p className="text-center small mt-3 mb-0">
          ¿Aún no tienes cuenta? <a href="/registro">Regístrate</a>
        </p>
      </form>
    </PanelAuth>
  );
}
