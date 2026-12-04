/** Aviso accesible de error o éxito: color + icono + texto (AGENTS.md §5). */

interface AvisoProps {
  tipo: 'error' | 'exito';
  mensaje: string;
}

export function Aviso({ tipo, mensaje }: AvisoProps) {
  return (
    <p
      className={`tosabus-aviso tosabus-aviso--${tipo}`}
      role={tipo === 'error' ? 'alert' : 'status'}
    >
      <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
        {tipo === 'exito' ? (
          <path
            d="M3 8.5 6.5 12 13 4.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <path
            d="M8 4.5v4m0 2.5h.01M7 2.4 1.6 12a1 1 0 0 0 .9 1.5h11a1 1 0 0 0 .9-1.5L9 2.4a1.2 1.2 0 0 0-2 0Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </svg>
      <span>{mensaje}</span>
    </p>
  );
}
