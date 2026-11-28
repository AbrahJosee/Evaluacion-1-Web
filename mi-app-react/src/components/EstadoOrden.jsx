import { ESTADOS } from '../ordenes';

// Estado de una orden como badge de color.
export default function EstadoOrden({ estado }) {
  return (
    <span
      className={`badge rounded-pill text-capitalize align-self-start ${ESTADOS[estado] ?? 'text-bg-light'}`}
    >
      {estado}
    </span>
  );
}
