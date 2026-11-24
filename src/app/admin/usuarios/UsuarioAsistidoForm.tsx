'use client';

import { useActionState } from 'react';
import { ACTIVIDADES_PROVIDENCIA, COMO_SUPO_HUB, COMUNAS_RM, GENEROS, OCUPACIONES } from '@/lib/constantes';
import { crearUsuarioAsistido, type EstadoUsuarioAsistido } from '@/app/admin/actions';

const inicial: EstadoUsuarioAsistido = {};
export function UsuarioAsistidoForm() {
  const [estado, action, pendiente] = useActionState(crearUsuarioAsistido, inicial);
  if (estado.ok && estado.claveTemporal && estado.correo) return <div className="card space-y-3 border-ok">
    <h2 className="text-ok">Cuenta lista para entregar</h2>
    <p>Correo: <b>{estado.correo}</b></p>
    <p>Clave temporal: <code className="rounded bg-section px-2 py-1 font-bold">{estado.claveTemporal}</code></p>
    <p className="text-sm text-mute">Entrégale estos datos en persona. Al iniciar sesión, la plataforma exigirá que cambie la clave.</p>
    <button type="button" className="btn btn-sec" onClick={() => window.location.reload()}>Registrar otra persona</button>
  </div>;
  return <form action={action} className="card space-y-4">
    <div><h2>Registrar con ayuda de recepción</h2><p className="text-sm text-mute">El administrador completa estos datos junto a la persona y le entrega una clave temporal.</p></div>
    {estado.error && <p role="alert" className="rounded-lg bg-badbg p-3 text-sm text-bad">{estado.error}</p>}
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="text-sm">RUT *<input name="rut" className="input mt-1" placeholder="12.345.678-5" required />{estado.errores?.rut && <small className="text-bad">{estado.errores.rut}</small>}</label>
      <label className="text-sm">Nombre completo *<input name="nombre_completo" className="input mt-1" required />{estado.errores?.nombre_completo && <small className="text-bad">{estado.errores.nombre_completo}</small>}</label>
      <label className="text-sm">Correo electrónico *<input name="correo" type="email" className="input mt-1" required />{estado.errores?.correo && <small className="text-bad">{estado.errores.correo}</small>}</label>
      <label className="text-sm">Celular *<input name="celular" className="input mt-1" placeholder="+56 9 XXXX XXXX" required />{estado.errores?.celular && <small className="text-bad">{estado.errores.celular}</small>}</label>
      <label className="text-sm">Comuna *<select name="comuna" className="input mt-1" defaultValue=""><option value="">Selecciona una comuna</option>{COMUNAS_RM.map((c) => <option key={c} value={c}>{c}</option>)}</select>{estado.errores?.comuna && <small className="text-bad">{estado.errores.comuna}</small>}</label>
      <label className="text-sm">Actividad en Providencia *<select name="actividad_providencia" className="input mt-1" defaultValue=""><option value="">Selecciona una opción</option>{ACTIVIDADES_PROVIDENCIA.map((x) => <option key={x.valor} value={x.valor}>{x.etiqueta}</option>)}</select>{estado.errores?.actividad_providencia && <small className="text-bad">{estado.errores.actividad_providencia}</small>}</label>
      <label className="text-sm">Ocupación *<select name="ocupacion" className="input mt-1" defaultValue=""><option value="">Selecciona una opción</option>{OCUPACIONES.map((x) => <option key={x.valor} value={x.valor}>{x.etiqueta}</option>)}</select>{estado.errores?.ocupacion && <small className="text-bad">{estado.errores.ocupacion}</small>}</label>
      <label className="text-sm">Género *<select name="genero" className="input mt-1" defaultValue=""><option value="">Selecciona una opción</option>{GENEROS.map((x) => <option key={x.valor} value={x.valor}>{x.etiqueta}</option>)}</select>{estado.errores?.genero && <small className="text-bad">{estado.errores.genero}</small>}</label>
      <label className="text-sm">Edad *<input name="edad" type="number" min="14" max="100" className="input mt-1" required />{estado.errores?.edad && <small className="text-bad">{estado.errores.edad}</small>}</label>
      <label className="text-sm">¿Cómo supo del Hub? *<select name="como_supo_hub" className="input mt-1" defaultValue=""><option value="">Selecciona una opción</option>{COMO_SUPO_HUB.map((x) => <option key={x.valor} value={x.valor}>{x.etiqueta}</option>)}</select>{estado.errores?.como_supo_hub && <small className="text-bad">{estado.errores.como_supo_hub}</small>}</label>
      <label className="text-sm sm:col-span-2">Si respondió “Otro”, ¿cómo supo del Hub?<input name="como_supo_otro" className="input mt-1" />{estado.errores?.como_supo_otro && <small className="text-bad">{estado.errores.como_supo_otro}</small>}</label>
    </div>
    <button type="submit" className="btn w-full sm:w-auto" disabled={pendiente}>{pendiente ? 'Creando cuenta…' : 'Crear cuenta y generar clave temporal'}</button>
  </form>;
}
