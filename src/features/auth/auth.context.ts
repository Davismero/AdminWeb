/** Contexto de sesión del panel (T-08, RF-02 y RF-40). */

import { createContext, useContext } from 'react';
import type { Credenciales, Sesion } from './types';

export interface ContextoAuth {
  sesion: Sesion | null;
  iniciar: (credenciales: Credenciales) => Promise<void>;
  salir: () => Promise<void>;
  token: string | null;
}

export const ContextoSesion = createContext<ContextoAuth | null>(null);

export function useAuth(): ContextoAuth {
  const contexto = useContext(ContextoSesion);
  if (!contexto) {
    throw new Error('useAuth debe usarse dentro de ProveedorAuth');
  }
  return contexto;
}
