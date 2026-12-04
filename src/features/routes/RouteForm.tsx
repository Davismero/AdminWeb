/** Formulario de alta y edición de ruta (T-08, RF-08). */

import { useState, type FormEvent } from 'react';
import { Aviso } from '../../shared/components/Aviso';
import { Campo } from '../../shared/components/Campo';
import { crearRuta, editarRuta } from './routes.service';
import type { DatosRuta, Ruta } from './types';

interface RouteFormProps {
  ruta?: Ruta;
  onGuardada: (ruta: Ruta) => void;
  onCancelar?: () => void;
}

const VACIO: DatosRuta = { nombre: '', origen: '', destino: '' };

export function RouteForm({ ruta, onGuardada, onCancelar }: RouteFormProps) {
  const [datos, setDatos] = useState<DatosRuta>(
    ruta
      ? { nombre: ruta.nombre, origen: ruta.origen, destino: ruta.destino }
      : VACIO,
  );
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError('');
    setCargando(true);
    try {
      const guardada = ruta
        ? await editarRuta(ruta.id, datos)
        : await crearRuta(datos);
      onGuardada(guardada);
      if (!ruta) {
        setDatos(VACIO);
      }
    } catch (fallo) {
      setError(
        fallo instanceof Error ? fallo.message : 'No se pudo guardar la ruta.',
      );
    } finally {
      setCargando(false);
    }
  }

  const sufijo = ruta?.id ?? 'nueva';

  return (
    <form className="tosabus-formulario" onSubmit={enviar}>
      <h3>{ruta ? `Editar ruta ${ruta.nombre}` : 'Nueva ruta'}</h3>
      <Campo etiqueta="Nombre de la ruta" htmlFor={`nombre-ruta-${sufijo}`}>
        <input
          id={`nombre-ruta-${sufijo}`}
          required
          maxLength={150}
          value={datos.nombre}
          onChange={(evento) =>
            setDatos({ ...datos, nombre: evento.target.value })
          }
        />
      </Campo>
      <div className="tosabus-fila">
        <Campo etiqueta="Origen" htmlFor={`origen-ruta-${sufijo}`}>
          <input
            id={`origen-ruta-${sufijo}`}
            required
            maxLength={120}
            value={datos.origen}
            onChange={(evento) =>
              setDatos({ ...datos, origen: evento.target.value })
            }
          />
        </Campo>
        <Campo etiqueta="Destino" htmlFor={`destino-ruta-${sufijo}`}>
          <input
            id={`destino-ruta-${sufijo}`}
            required
            maxLength={120}
            value={datos.destino}
            onChange={(evento) =>
              setDatos({ ...datos, destino: evento.target.value })
            }
          />
        </Campo>
      </div>
      {error ? <Aviso tipo="error" mensaje={error} /> : null}
      <div className="tosabus-acciones">
        <button
          className="tosabus-boton-principal"
          type="submit"
          disabled={cargando}
        >
          {ruta ? 'Guardar cambios' : 'Crear ruta'}
        </button>
        {onCancelar ? (
          <button
            className="tosabus-boton-secundario"
            type="button"
            onClick={onCancelar}
          >
            Cancelar
          </button>
        ) : null}
      </div>
    </form>
  );
}
