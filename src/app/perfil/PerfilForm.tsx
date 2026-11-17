'use client';

import { useActionState } from 'react';
import { actualizarPerfil } from './actions';
import type { EstadoForm } from '@/app/auth/actions';
import {
  ACTIVIDADES_PROVIDENCIA,
  COMO_SUPO_HUB,
  COMUNAS_RM,
  GENEROS,
  OCUPACIONES,
} from '@/lib/constantes';
import { EDAD_MAX, EDAD_MIN, formatearCelular, formatearRut } from '@/lib/validacion';

const inicial: EstadoForm = {};

export function PerfilForm({ valores }: { valores: Record<string, string> }) {
  const [estado, action, pendiente] = useActionState(actualizarPerfil, inicial);
  const v = estado.valores ?? valores;
  const errores = estado.errores ?? {};
  const ocupacionSel = OCUPACIONES.find((o) => o.valor === v.ocupacion);

  return (
    <form
      key={JSON.stringify(estado)}
      action={action}
      className="space-y-4"
      aria-describedby={estado.error ? 'error-perfil' : undefined}
    >
      {estado.error && (
        <p id="error-perfil" role="alert" className="rounded-lg bg-badbg px-3 py-2 text-sm text-bad">
          {estado.error}
        </p>
      )}
      {estado.aviso && (
        <p role="status" className="rounded-lg bg-okbg px-3 py-2 text-sm text-ok">
          {estado.aviso}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="rut" className="etiqueta">RUT *</label>
          <input
            id="rut"
            name="rut"
            className={`input ${errores.rut ? 'input-mal' : ''}`}
            defaultValue={v.rut ?? ''}
            onBlur={(e) => {
              if (e.target.value.trim()) e.target.value = formatearRut(e.target.value);
            }}
            aria-invalid={!!errores.rut}
          />
          {errores.rut && <p className="mt-1 text-xs text-bad">{errores.rut}</p>}
        </div>

        <div>
          <label htmlFor="nombre_completo" className="etiqueta">Nombre completo *</label>
          <input
            id="nombre_completo"
            name="nombre_completo"
            autoComplete="name"
            className={`input ${errores.nombre_completo ? 'input-mal' : ''}`}
            defaultValue={v.nombre_completo ?? ''}
            aria-invalid={!!errores.nombre_completo}
          />
          {errores.nombre_completo && (
            <p className="mt-1 text-xs text-bad">{errores.nombre_completo}</p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <span className="etiqueta">Correo electrónico (tu usuario)</span>
          <input className="input opacity-60" value={v.correo ?? ''} readOnly aria-readonly />
          <p className="mt-1 text-xs text-mute">El correo es tu usuario; para cambiarlo escribe a la municipalidad.</p>
        </div>

        <div>
          <label htmlFor="celular" className="etiqueta">Celular *</label>
          <input
            id="celular"
            name="celular"
            inputMode="tel"
            autoComplete="tel"
            placeholder="+56 9 XXXX XXXX"
            className={`input ${errores.celular ? 'input-mal' : ''}`}
            defaultValue={v.celular ?? ''}
            onBlur={(e) => {
              if (e.target.value.trim()) e.target.value = formatearCelular(e.target.value);
            }}
            aria-invalid={!!errores.celular}
          />
          {errores.celular && <p className="mt-1 text-xs text-bad">{errores.celular}</p>}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="comuna" className="etiqueta">Comuna *</label>
          <input
            id="comuna"
            name="comuna"
            list="lista-comunas"
            className={`input ${errores.comuna ? 'input-mal' : ''}`}
            defaultValue={v.comuna ?? ''}
            aria-invalid={!!errores.comuna}
          />
          <datalist id="lista-comunas">
            {COMUNAS_RM.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          {errores.comuna && <p className="mt-1 text-xs text-bad">{errores.comuna}</p>}
        </div>

        <div>
          <label htmlFor="actividad_providencia" className="etiqueta">
            ¿Qué actividad realizas en la comuna de Providencia? *
          </label>
          <select
            id="actividad_providencia"
            name="actividad_providencia"
            className={`input ${errores.actividad_providencia ? 'input-mal' : ''}`}
            defaultValue={v.actividad_providencia ?? ''}
            aria-invalid={!!errores.actividad_providencia}
          >
            <option value="">Selecciona una opción</option>
            {ACTIVIDADES_PROVIDENCIA.map((a) => (
              <option key={a.valor} value={a.valor}>{a.etiqueta}</option>
            ))}
          </select>
          {errores.actividad_providencia && (
            <p className="mt-1 text-xs text-bad">{errores.actividad_providencia}</p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="ocupacion" className="etiqueta">¿A qué se dedica? *</label>
          <select
            id="ocupacion"
            name="ocupacion"
            className={`input ${errores.ocupacion ? 'input-mal' : ''}`}
            defaultValue={v.ocupacion ?? ''}
            aria-invalid={!!errores.ocupacion}
            aria-describedby="desc-ocupacion-perfil"
          >
            <option value="">Selecciona una opción</option>
            {OCUPACIONES.map((o) => (
              <option key={o.valor} value={o.valor}>{o.etiqueta}</option>
            ))}
          </select>
          <p id="desc-ocupacion-perfil" className="mt-1 min-h-5 text-xs text-mute">
            {ocupacionSel?.descripcion ?? ''}
          </p>
          {errores.ocupacion && <p className="mt-1 text-xs text-bad">{errores.ocupacion}</p>}
        </div>

        <div>
          <label htmlFor="genero" className="etiqueta">Género *</label>
          <select
            id="genero"
            name="genero"
            className={`input ${errores.genero ? 'input-mal' : ''}`}
            defaultValue={v.genero ?? ''}
            aria-invalid={!!errores.genero}
          >
            <option value="">Selecciona una opción</option>
            {GENEROS.map((g) => (
              <option key={g.valor} value={g.valor}>{g.etiqueta}</option>
            ))}
          </select>
          {errores.genero && <p className="mt-1 text-xs text-bad">{errores.genero}</p>}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="edad" className="etiqueta">Edad *</label>
          <input
            id="edad"
            name="edad"
            type="number"
            inputMode="numeric"
            min={EDAD_MIN}
            max={EDAD_MAX}
            className={`input ${errores.edad ? 'input-mal' : ''}`}
            defaultValue={v.edad ?? ''}
            aria-invalid={!!errores.edad}
          />
          {errores.edad && <p className="mt-1 text-xs text-bad">{errores.edad}</p>}
        </div>
        <div>
          <label htmlFor="como_supo_hub" className="etiqueta">¿Cómo supiste del Hub? *</label>
          <select
            id="como_supo_hub"
            name="como_supo_hub"
            className={`input ${errores.como_supo_hub ? 'input-mal' : ''}`}
            defaultValue={v.como_supo_hub ?? ''}
            aria-invalid={!!errores.como_supo_hub}
          >
            <option value="">Selecciona una opción</option>
            {COMO_SUPO_HUB.map((c) => (
              <option key={c.valor} value={c.valor}>{c.etiqueta}</option>
            ))}
          </select>
          {errores.como_supo_hub && <p className="mt-1 text-xs text-bad">{errores.como_supo_hub}</p>}
        </div>
      </div>

      {v.como_supo_hub === 'otro' && (
        <div>
          <label htmlFor="como_supo_otro" className="etiqueta">Cuéntanos cómo supiste del Hub *</label>
          <input
            id="como_supo_otro"
            name="como_supo_otro"
            className={`input ${errores.como_supo_otro ? 'input-mal' : ''}`}
            defaultValue={v.como_supo_otro ?? ''}
            aria-invalid={!!errores.como_supo_otro}
          />
          {errores.como_supo_otro && <p className="mt-1 text-xs text-bad">{errores.como_supo_otro}</p>}
        </div>
      )}

      <button type="submit" className="btn" disabled={pendiente}>
        {pendiente ? 'Guardando…' : 'Guardar cambios'}
      </button>
    </form>
  );
}
