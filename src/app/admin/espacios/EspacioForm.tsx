'use client';

import { useActionState, useState } from 'react';
import {
  actualizarEspacio,
  crearEspacio,
  subirImagen,
  type EstadoAdmin,
} from '@/app/admin/actions';
import type { Espacio } from '@/lib/reservas';

const inicial: EstadoAdmin = {};

export function EspacioForm({ espacio }: { espacio?: Espacio }) {
  const [estado, formAction, pendiente] = useActionState(
    espacio ? actualizarEspacio : crearEspacio,
    inicial,
  );
  const [imagenUrl, setImagenUrl] = useState(espacio?.imagen_url ?? '');
  const [subiendo, setSubiendo] = useState(false);
  const [mensajeImagen, setMensajeImagen] = useState('');

  async function elegirImagen(file: File | null) {
    if (!file) return;
    setSubiendo(true);
    setMensajeImagen('');
    const fd = new FormData();
    fd.append('imagen', file);
    const res = await subirImagen(fd);
    if (res.url) {
      setImagenUrl(res.url);
      setMensajeImagen('Imagen subida.');
    } else {
      setMensajeImagen(res.error ?? 'No se pudo subir la imagen.');
    }
    setSubiendo(false);
  }

  return (
    <form action={formAction} className="card space-y-4">
      <h2>{espacio ? `Editar espacio #${espacio.id}` : 'Crear espacio'}</h2>
      {estado.error && (
        <p role="alert" className="rounded-lg bg-badbg px-3 py-2 text-sm text-bad">{estado.error}</p>
      )}
      {estado.ok && (
        <p role="status" className="rounded-lg bg-okbg px-3 py-2 text-sm text-ok">{estado.ok}</p>
      )}

      <input type="hidden" name="id" value={espacio?.id ?? ''} />
      <input type="hidden" name="imagen_url" value={imagenUrl} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="nombre" className="etiqueta">Nombre *</label>
          <input id="nombre" name="nombre" className="input" defaultValue={espacio?.nombre} required />
        </div>
        <div>
          <label htmlFor="tipo" className="etiqueta">Tipo *</label>
          <select id="tipo" name="tipo" className="input" defaultValue={espacio?.tipo ?? 'sala'}>
            <option value="cowork">Cowork</option>
            <option value="sala">Sala</option>
            <option value="otro">Otro</option>
          </select>
        </div>
        <div>
          <label htmlFor="piso" className="etiqueta">Piso</label>
          <input id="piso" name="piso" className="input" defaultValue={espacio?.piso ?? ''} placeholder="Piso 1" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="capacidad" className="etiqueta">Capacidad *</label>
            <input id="capacidad" name="capacidad" type="number" min={1} className="input" defaultValue={espacio?.capacidad ?? 8} required />
          </div>
          <div>
            <label htmlFor="max_bloques" className="etiqueta">Máx. horas *</label>
            <input id="max_bloques" name="max_bloques" type="number" min={1} max={24} className="input" defaultValue={espacio?.max_bloques ?? 1} required />
          </div>
        </div>
      </div>

      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="requiere_archivo" value="true" defaultChecked={espacio?.requiere_archivo} />
        <span>Solicitar un archivo al reservar. Administración revisará la solicitud y fijará el tiempo que se descontará del cupo.</span>
      </label>

      <div>
        <label htmlFor="imagen" className="etiqueta">Imagen del espacio</label>
        <input
          id="imagen"
          name="imagen_file"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="input"
          onChange={(e) => elegirImagen(e.target.files?.[0] ?? null)}
        />
        <p className="mt-1 text-xs text-mute">
          Sube un PNG/JPG/WEBP (máx. 5 MB) o pega una URL. Reemplaza el archivo en{' '}
          <code className="rounded bg-section px-1">public/assets/espacios/</code> si prefieres servirla localmente.
        </p>
        {mensajeImagen && <p className="mt-1 text-xs text-alert">{mensajeImagen}</p>}
        {subiendo && <p className="mt-1 text-xs text-mute">Subiendo…</p>}
        {imagenUrl && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={imagenUrl} alt="Vista previa del espacio" className="mt-3 h-32 rounded-lg border border-edge object-cover" />
        )}
      </div>

      <div>
        <span className="etiqueta">URL de imagen (opcional)</span>
        <p className="text-xs text-mute">Se usa la imagen subida; este campo queda registrado en imagen_url.</p>
      </div>

      <div className="flex gap-2">
        <button type="submit" className="btn" disabled={pendiente || subiendo}>
          {pendiente ? 'Guardando…' : espacio ? 'Guardar cambios' : 'Crear espacio'}
        </button>
        <a href="/admin/espacios" className="btn btn-sec">Cancelar</a>
      </div>
    </form>
  );
}
