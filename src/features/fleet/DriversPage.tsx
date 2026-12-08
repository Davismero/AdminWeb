/** Gestión y registro de conductores de la cooperativa (T-11, T-13, RF-33). */

import { useEffect, useState } from 'react';
import { Aviso } from '../../shared/components/Aviso';
import { Campo } from '../../shared/components/Campo';
import {
  crearConductor,
  crearCuentaConductor,
  desactivarConductor,
  listarConductores,
  restablecerContrasenaConductor,
} from './fleet.service';
import type { Conductor } from './types';

export function DriversPage() {
  const [conductores, setConductores] = useState<Conductor[] | null>(null);
  const [nombre, setNombre] = useState('');
  const [licencia, setLicencia] = useState('');
  const [telefono, setTelefono] = useState('');
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');
  const [usuarioRestableciendo, setUsuarioRestableciendo] = useState<
    string | null
  >(null);
  const [nuevaContrasena, setNuevaContrasena] = useState('');

  useEffect(() => {
    let activo = true;
    void listarConductores()
      .then((lista) => {
        if (activo) {
          setConductores(lista);
          setError('');
        }
      })
      .catch((fallo: unknown) => {
        if (activo) {
          setError(
            fallo instanceof Error
              ? fallo.message
              : 'No se pudieron cargar los conductores.',
          );
        }
      });
    return () => {
      activo = false;
    };
  }, []);

  async function manejarRegistro(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError('');
    setExito('');
    if (!nombre.trim() || !licencia.trim()) {
      setError('El nombre y el número de licencia son obligatorios.');
      return;
    }
    if (!correo.trim() || contrasena.length < 8) {
      setError(
        'Ingresa un correo válido y una contraseña de al menos 8 caracteres para que el conductor ingrese a la app.',
      );
      return;
    }
    setGuardando(true);
    try {
      const cuenta = await crearCuentaConductor({
        correo: correo.trim(),
        contrasena,
      });
      const nuevo = await crearConductor({
        nombre: nombre.trim(),
        licencia: licencia.trim(),
        telefono: telefono.trim() || null,
        usuarioId: cuenta.id,
      });
      setConductores((anteriores) => [
        { ...nuevo, correo: cuenta.correo, usuarioId: cuenta.id },
        ...(anteriores ?? []),
      ]);
      setNombre('');
      setLicencia('');
      setTelefono('');
      setCorreo('');
      setContrasena('');
      setExito(
        `Conductor "${nuevo.nombre}" registrado. Ya puede iniciar sesión en la app móvil con ${cuenta.correo}.`,
      );
    } catch (fallo) {
      setError(
        fallo instanceof Error
          ? fallo.message
          : 'No se pudo registrar el conductor.',
      );
    } finally {
      setGuardando(false);
    }
  }

  async function manejarDesactivar(conductor: Conductor) {
    setError('');
    setExito('');
    try {
      await desactivarConductor(conductor.id);
      setConductores((anteriores) =>
        (anteriores ?? []).map((item) =>
          item.id === conductor.id ? { ...item, activo: false } : item,
        ),
      );
      setExito(`Conductor "${conductor.nombre}" desactivado.`);
    } catch (fallo) {
      setError(
        fallo instanceof Error
          ? fallo.message
          : 'No se pudo desactivar el conductor.',
      );
    }
  }

  async function manejarRestablecerContrasena(conductor: Conductor) {
    if (!conductor.usuarioId) return;
    setError('');
    setExito('');
    if (nuevaContrasena.length < 8) {
      setError('La nueva contraseña debe tener al menos 8 caracteres.');
      return;
    }
    try {
      await restablecerContrasenaConductor(
        conductor.usuarioId,
        nuevaContrasena,
      );
      setExito(
        `Contraseña actualizada para "${conductor.nombre}" (${conductor.correo ?? 'conductor'}).`,
      );
      setUsuarioRestableciendo(null);
      setNuevaContrasena('');
    } catch (fallo) {
      setError(
        fallo instanceof Error
          ? fallo.message
          : 'No se pudo actualizar la contraseña.',
      );
    }
  }

  return (
    <section>
      <div className="tosabus-encabezado-seccion">
        <h2>Conductores</h2>
      </div>

      {error && <Aviso tipo="error" mensaje={error} />}
      {exito && <Aviso tipo="exito" mensaje={exito} />}

      <form
        className="tosabus-formulario"
        onSubmit={(evento) => void manejarRegistro(evento)}
      >
        <h3>Registrar conductor</h3>
        <p className="tosabus-texto-secundario">
          Da de alta a los conductores autorizados de la cooperativa para
          asignarlos a rutas y viajes.
        </p>
        <Campo etiqueta="Nombre completo" htmlFor="conductor-nombre">
          <input
            id="conductor-nombre"
            type="text"
            value={nombre}
            onChange={(evento) => setNombre(evento.target.value)}
            placeholder="Ej. Carlos Mendoza"
            required
          />
        </Campo>
        <div className="tosabus-fila">
          <Campo etiqueta="Licencia profesional" htmlFor="conductor-licencia">
            <input
              id="conductor-licencia"
              type="text"
              value={licencia}
              onChange={(evento) => setLicencia(evento.target.value)}
              placeholder="Ej. EC-130099"
              required
            />
          </Campo>
          <Campo etiqueta="Teléfono" htmlFor="conductor-telefono">
            <input
              id="conductor-telefono"
              type="text"
              value={telefono}
              onChange={(evento) => setTelefono(evento.target.value)}
              placeholder="Ej. 0991234567"
            />
          </Campo>
        </div>
        <div className="tosabus-fila">
          <Campo
            etiqueta="Correo de acceso (app móvil)"
            htmlFor="conductor-correo"
          >
            <input
              id="conductor-correo"
              type="email"
              value={correo}
              onChange={(evento) => setCorreo(evento.target.value)}
              placeholder="Ej. carlos@tosabus.demo"
              required
            />
          </Campo>
          <Campo
            etiqueta="Contraseña (mín. 8 caracteres)"
            htmlFor="conductor-contrasena"
          >
            <input
              id="conductor-contrasena"
              type="password"
              minLength={8}
              value={contrasena}
              onChange={(evento) => setContrasena(evento.target.value)}
              placeholder="Contraseña para el móvil"
              required
            />
          </Campo>
        </div>
        <button
          className="tosabus-boton-principal"
          type="submit"
          disabled={guardando}
        >
          {guardando ? 'Registrando…' : 'Registrar conductor'}
        </button>
      </form>

      <h3>Conductores registrados</h3>
      {conductores === null ? (
        <p className="tosabus-texto-secundario">Cargando conductores…</p>
      ) : conductores.length === 0 ? (
        <p className="tosabus-texto-secundario">
          No hay conductores registrados todavía.
        </p>
      ) : (
        <ul className="tosabus-lista">
          {conductores.map((conductor) => (
            <li key={conductor.id} className="tosabus-tarjeta">
              <div className="tosabus-fila">
                <div>
                  <strong>{conductor.nombre}</strong>
                  <p className="tosabus-texto-secundario">
                    Licencia: {conductor.licencia}
                    {conductor.telefono
                      ? ` · Tel: ${conductor.telefono}`
                      : ''}{' '}
                    · {conductor.activo ? 'Activo' : 'Inactivo'}
                  </p>
                  <p className="tosabus-texto-secundario">
                    Correo de acceso:{' '}
                    {conductor.correo ?? 'Sin cuenta de acceso vinculada'}
                  </p>
                </div>
                <div className="tosabus-acciones">
                  {conductor.usuarioId && (
                    <button
                      className="tosabus-boton-secundario"
                      type="button"
                      onClick={() => {
                        setUsuarioRestableciendo(
                          usuarioRestableciendo === conductor.usuarioId
                            ? null
                            : (conductor.usuarioId ?? null),
                        );
                        setNuevaContrasena('');
                      }}
                    >
                      Restablecer contraseña
                    </button>
                  )}
                  {conductor.activo && (
                    <button
                      className="tosabus-boton-secundario"
                      type="button"
                      onClick={() => void manejarDesactivar(conductor)}
                    >
                      Desactivar
                    </button>
                  )}
                </div>
              </div>
              {usuarioRestableciendo === conductor.usuarioId && (
                <div className="tosabus-fila" style={{ marginTop: 12 }}>
                  <input
                    type="password"
                    minLength={8}
                    value={nuevaContrasena}
                    onChange={(evento) =>
                      setNuevaContrasena(evento.target.value)
                    }
                    placeholder="Nueva contraseña (mín. 8 caracteres)"
                  />
                  <button
                    className="tosabus-boton-principal"
                    type="button"
                    onClick={() => void manejarRestablecerContrasena(conductor)}
                  >
                    Guardar nueva contraseña
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
