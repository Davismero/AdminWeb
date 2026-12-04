/** Campo de formulario etiquetado, en español y accesible. */

import type { ReactNode } from 'react';

interface CampoProps {
  etiqueta: string;
  htmlFor: string;
  children: ReactNode;
  pista?: string;
}

export function Campo({ etiqueta, htmlFor, children, pista }: CampoProps) {
  return (
    <div className="tosabus-campo">
      <label htmlFor={htmlFor}>{etiqueta}</label>
      {children}
      {pista ? (
        <small className="tosabus-texto-secundario">{pista}</small>
      ) : null}
    </div>
  );
}
