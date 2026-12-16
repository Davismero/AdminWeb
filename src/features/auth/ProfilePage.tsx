/** Perfil del usuario autenticado en el panel web (T-40, RF-04). */

import { useEffect, useState } from 'react';
import { apiFetch } from '../../services/api';
import { Aviso } from '../../shared/components/Aviso';
import { Campo } from '../../shared/components/Campo';

interface PerfilUsuario {
  id: string;
  correo: string;
  rol: string;
  nombre?: string;
  telefono?: string;
}

export function ProfilePage() {
  const [correo, setCorreo] = useState('');
  const [rol, setRol] = useState('');
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exito, setExito] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;
    async function cargar() {
      try {
        const perfil = await apiFetch<PerfilUsuario>('/auth/perfil');
        if (!activo) return;
        setCorreo(perfil.correo ?? '');
        setRol(perfil.rol ?? '');
        setNombre(perfil.nombre ?? '');
        setTelefono(perfil.telefono ?? '');
      } catch (e) {
        if (!activo) return;
        setError(
          e instanceof Error ? e.message : 'No se pudo cargar tu perfil.',
        );
      } finally {
        if (activo) setCargando(false);
      }
    }
    void cargar();
    return () => {
      activo = false;
    };
  }, []);

  async function manejarGuardar(evento: React.FormEvent) {
    evento.preventDefault();
    if (!nombre.trim()) {
      setError('El nombre no puede estar vacío.');
      return;
    }
    setGuardando(true);
    setError(null);
    setExito(null);
    try {
      const actualizado = await apiFetch<PerfilUsuario>('/auth/perfil', {
        method: 'PATCH',
        body: JSON.stringify({
          nombre: nombre.trim(),
          telefono: telefono.trim() || undefined,
        }),
      });
      setNombre(actualizado.nombre ?? nombre.trim());
      setTelefono(actualizado.telefono ?? telefono.trim());
      setExito('Perfil actualizado correctamente.');
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'No se pudo actualizar el perfil.',
      );
    } finally {
      setGuardando(false);
    }
  }

  return (
    <section className="tosabus-tarjeta">
      <h2 className="tosabus-subtitulo">Mi perfil</h2>
      {error ? <Aviso tipo="error" mensaje={error} /> : null}
      {exito ? <Aviso tipo="exito" mensaje={exito} /> : null}

      {cargando ? (
        <p className="tosabus-texto-secundario">Cargando perfil...</p>
      ) : (
        <form className="tosabus-formulario" onSubmit={manejarGuardar}>
          <p className="tosabus-texto-secundario">
            Correo: <strong>{correo || 'Sin correo'}</strong> · Rol:{' '}
            <strong>{rol || 'administrador'}</strong>
          </p>
          <Campo
            etiqueta="Nombre completo"
            id="perfil-nombre"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Tu nombre"
            required
          />
          <Campo
            etiqueta="Teléfono (opcional)"
            id="perfil-telefono"
            value={telefono}
            onChange={(e) => setTelefono(e.target.value)}
            placeholder="0991234567"
          />
          <button
            className="tosabus-boton-primario"
            type="submit"
            disabled={guardando}
          >
            {guardando ? 'Guardando...' : 'Guardar cambios'}
          </button>
        </form>
      )}
    </section>
  );
}
