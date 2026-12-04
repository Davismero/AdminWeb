/** Listado y gestión de rutas y paradas (T-08, RF-08). */

import { useEffect, useState } from 'react';
import { Aviso } from '../../shared/components/Aviso';
import { ParadasEditor } from './ParadasEditor';
import { RouteForm } from './RouteForm';
import { desactivarRuta, listarRutas, obtenerRuta } from './routes.service';
import type { Ruta } from './types';

export function RoutesPage() {
  const [rutas, setRutas] = useState<Ruta[] | null>(null);
  const [error, setError] = useState('');
  const [rutaEnEdicion, setRutaEnEdicion] = useState<string | null>(null);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [rutaExpandida, setRutaExpandida] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;
    void listarRutas()
      .then((respuesta) => {
        if (activo) {
          setRutas(respuesta);
          setError('');
        }
      })
      .catch((fallo: unknown) => {
        if (activo) {
          setError(
            fallo instanceof Error
              ? fallo.message
              : 'No se pudieron cargar las rutas.',
          );
        }
      });
    return () => {
      activo = false;
    };
  }, []);

  function reemplazar(actualizada: Ruta) {
    setRutas((anteriores) =>
      (anteriores ?? []).map((ruta) =>
        ruta.id === actualizada.id ? actualizada : ruta,
      ),
    );
  }

  async function desactivar(ruta: Ruta) {
    setError('');
    try {
      await desactivarRuta(ruta.id);
      setRutas((anteriores) =>
        (anteriores ?? []).filter((candidata) => candidata.id !== ruta.id),
      );
    } catch (fallo) {
      setError(
        fallo instanceof Error
          ? fallo.message
          : 'No se pudo desactivar la ruta.',
      );
    }
  }

  async function alternarParadas(ruta: Ruta) {
    if (rutaExpandida === ruta.id) {
      setRutaExpandida(null);
      return;
    }
    setRutaExpandida(ruta.id);
    if (ruta.paradas.length === 0) {
      try {
        reemplazar(await obtenerRuta(ruta.id));
      } catch (fallo) {
        setError(
          fallo instanceof Error
            ? fallo.message
            : 'No se pudieron cargar las paradas.',
        );
      }
    }
  }

  return (
    <section aria-labelledby="titulo-rutas">
      <div className="tosabus-cabecera-seccion">
        <h2 id="titulo-rutas">Rutas y paradas</h2>
        <button
          className="tosabus-boton-principal"
          type="button"
          onClick={() => {
            setMostrarFormulario(true);
            setRutaEnEdicion(null);
          }}
        >
          Nueva ruta
        </button>
      </div>

      {mostrarFormulario ? (
        <RouteForm
          onGuardada={(creada) => {
            setRutas((anteriores) => [...(anteriores ?? []), creada]);
            setMostrarFormulario(false);
          }}
          onCancelar={() => setMostrarFormulario(false)}
        />
      ) : null}

      {error ? <Aviso tipo="error" mensaje={error} /> : null}
      {rutas === null ? (
        <p className="tosabus-texto-secundario" role="status">
          Cargando rutas…
        </p>
      ) : null}
      {rutas?.length === 0 ? (
        <p className="tosabus-texto-secundario">
          No hay rutas activas. Crea una para comenzar.
        </p>
      ) : null}

      {rutas && rutas.length > 0 ? (
        <ul className="tosabus-lista-tarjetas">
          {rutas.map((ruta) => (
            <li key={ruta.id} className="tosabus-tarjeta">
              <div className="tosabus-tarjeta-contenido">
                <div className="tosabus-cabecera-seccion">
                  <div>
                    <h3>{ruta.nombre}</h3>
                    <p className="tosabus-texto-secundario">
                      {ruta.origen} → {ruta.destino}
                    </p>
                  </div>
                  <span className="tosabus-insignia-exito" role="status">
                    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <path
                        d="M3 8.5 6.5 12 13 4.5"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    Activa
                  </span>
                </div>

                <p className="tosabus-texto-secundario">
                  {ruta.paradas.length}{' '}
                  {ruta.paradas.length === 1 ? 'parada' : 'paradas'}
                </p>

                <div className="tosabus-acciones">
                  <button
                    className="tosabus-boton-secundario"
                    type="button"
                    onClick={() => void alternarParadas(ruta)}
                    aria-expanded={rutaExpandida === ruta.id}
                  >
                    {rutaExpandida === ruta.id
                      ? 'Ocultar paradas'
                      : 'Gestionar paradas'}
                  </button>
                  <button
                    className="tosabus-boton-secundario"
                    type="button"
                    onClick={() => setRutaEnEdicion(ruta.id)}
                  >
                    Editar ruta
                  </button>
                  <button
                    className="tosabus-boton-peligro"
                    type="button"
                    onClick={() => void desactivar(ruta)}
                  >
                    Desactivar
                  </button>
                </div>

                {rutaEnEdicion === ruta.id ? (
                  <RouteForm
                    ruta={ruta}
                    onGuardada={(actualizada) => {
                      reemplazar(actualizada);
                      setRutaEnEdicion(null);
                    }}
                    onCancelar={() => setRutaEnEdicion(null)}
                  />
                ) : null}

                {rutaExpandida === ruta.id ? (
                  <ParadasEditor ruta={ruta} onRutaActualizada={reemplazar} />
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
