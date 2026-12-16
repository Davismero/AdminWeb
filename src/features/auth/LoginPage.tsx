/** Pantalla de inicio de sesión del panel (T-08, RF-02). */

import { useState, type FormEvent } from 'react';
import { Aviso } from '../../shared/components/Aviso';
import { Campo } from '../../shared/components/Campo';
import { useAuth } from './auth.context';

export function LoginPage() {
  const { iniciar } = useAuth();
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError('');
    setCargando(true);
    try {
      await iniciar({ correo, contrasena });
    } catch (fallo) {
      setError(
        fallo instanceof Error
          ? fallo.message
          : 'No se pudo iniciar sesión. Inténtalo de nuevo.',
      );
    } finally {
      setCargando(false);
    }
  }

  return (
    <main className="tosabus-layout">
      <section className="tosabus-tarjeta" aria-labelledby="titulo-login">
        <div className="tosabus-tarjeta-contenido">
          <img
            src="/logo-tosabus.png"
            alt="Logo de TosaBus"
            className="tosabus-logo-login"
          />
          <span className="tosabus-detalle-dorado" aria-hidden="true" />
          <h1 className="tosabus-titulo" id="titulo-login">
            Iniciar sesión
          </h1>
          <p className="tosabus-texto-secundario">
            Ingresa con tu cuenta de administrador para gestionar rutas,
            horarios y tarifas.
          </p>

          <form className="tosabus-formulario" onSubmit={enviar}>
            <Campo etiqueta="Correo electrónico" htmlFor="correo">
              <input
                id="correo"
                name="correo"
                type="email"
                autoComplete="username"
                required
                value={correo}
                onChange={(evento) => setCorreo(evento.target.value)}
              />
            </Campo>
            <Campo etiqueta="Contraseña" htmlFor="contrasena">
              <input
                id="contrasena"
                name="contrasena"
                type="password"
                autoComplete="current-password"
                required
                value={contrasena}
                onChange={(evento) => setContrasena(evento.target.value)}
              />
            </Campo>

            {error ? <Aviso tipo="error" mensaje={error} /> : null}

            <button
              className="tosabus-boton-principal"
              type="submit"
              disabled={cargando}
            >
              {cargando ? 'Ingresando…' : 'Ingresar'}
            </button>
          </form>
          <div style={{ marginTop: 'var(--tosabus-espacio-2)' }}>
            <p
              className="tosabus-texto-secundario"
              style={{ marginBottom: 8, textAlign: 'center' }}
            >
              Acceso rápido de demostración:
            </p>
            <button
              className="tosabus-boton-secundario"
              type="button"
              style={{ width: '100%' }}
              onClick={() => {
                setCorreo('admin@tosabus.demo');
                setContrasena('TosaBusDemo2026!');
                setError('');
              }}
            >
              Demo Administrador
            </button>
          </div>
          <p
            className="tosabus-texto-secundario"
            style={{
              marginTop: 'var(--tosabus-espacio-2)',
              textAlign: 'center',
            }}
          >
            <a href="/privacidad.html" target="_blank" rel="noreferrer">
              Política de Privacidad
            </a>
          </p>
        </div>
      </section>
    </main>
  );
}
