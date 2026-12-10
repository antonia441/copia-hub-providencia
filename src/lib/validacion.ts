import {
  ACTIVIDADES_PROVIDENCIA,
  COMO_SUPO_HUB,
  COMUNAS_RM,
  GENEROS,
  OCUPACIONES,
} from './constantes';

export const EDAD_MIN = 14;
export const EDAD_MAX = 100;

/* ============================ RUT chileno ============================ */
function digitoVerificador(numero: string): string {
  let suma = 0;
  let multiplicador = 2;
  for (let i = numero.length - 1; i >= 0; i--) {
    suma += Number(numero[i]) * multiplicador;
    multiplicador = multiplicador === 7 ? 2 : multiplicador + 1;
  }
  const resto = 11 - (suma % 11);
  if (resto === 10) return 'k';
  if (resto === 11) return '0';
  return String(resto);
}

export function normalizarRut(txt: string): string {
  let s = String(txt ?? '')
    .trim()
    .toLowerCase()
    .replace(/[.\s]/g, '');
  if (/^\d{7,9}[0-9k]$/.test(s) && !s.includes('-')) {
    s = `${s.slice(0, -1)}-${s.slice(-1)}`;
  }
  return s;
}

export function rutValido(txt: string): boolean {
  const s = normalizarRut(txt);
  const m = /^(\d{7,9})-([0-9k])$/.exec(s);
  if (!m) return false;
  return digitoVerificador(m[1]) === m[2];
}

export function formatearRut(txt: string): string {
  const s = normalizarRut(txt);
  if (!/^(\d{7,9})-([0-9k])$/.test(s)) return s;
  const [numero, dv] = s.split('-');
  return `${numero.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}-${dv}`;
}

/* ======================= Celular chileno ======================= */
export function normalizarCelular(txt: string): string {
  return String(txt ?? '')
    .trim()
    .replace(/[\s.-]/g, '')
    .replace(/^\+/, '');
}

export function celularValido(txt: string): boolean {
  const s = normalizarCelular(txt);
  return /^(569\d{8}|9\d{8})$/.test(s);
}

export function formatearCelular(txt: string): string {
  const s = normalizarCelular(txt);
  let digitos = s;
  if (/^569\d{8}$/.test(s)) digitos = s.slice(2); // deja 9XXXXXXXX
  if (!/^9\d{8}$/.test(digitos)) return txt;
  return `+56 9 ${digitos.slice(1, 5)} ${digitos.slice(5)}`;
}

/* ============================ Correo ============================ */
export function correoValido(txt: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(txt ?? '').trim());
}

/* ===================== Validación del perfil ===================== */
export interface DatosPerfil {
  rut: string;
  nombre_completo: string;
  correo: string;
  comuna: string;
  actividad_providencia: string;
  celular: string;
  ocupacion: string;
  genero: string;
  edad: string;
  como_supo_hub: string;
  como_supo_otro: string;
}

export const CAMPOS_REQUERIDOS: { campo: keyof DatosPerfil; etiqueta: string }[] = [
  { campo: 'rut', etiqueta: 'RUT' },
  { campo: 'nombre_completo', etiqueta: 'Nombre completo' },
  { campo: 'correo', etiqueta: 'Correo electrónico' },
  { campo: 'comuna', etiqueta: 'Comuna' },
  { campo: 'actividad_providencia', etiqueta: 'Actividad en Providencia' },
  { campo: 'celular', etiqueta: 'Celular' },
  { campo: 'ocupacion', etiqueta: 'A qué se dedica' },
  { campo: 'genero', etiqueta: 'Género' },
];

export function validarPerfil(datos: Partial<DatosPerfil>): {
  errores: Partial<Record<keyof DatosPerfil | 'password' | 'confirmar', string>>;
  valores: DatosPerfil;
} {
  const valores: DatosPerfil = {
    rut: formatearRut(String(datos.rut ?? '')),
    nombre_completo: String(datos.nombre_completo ?? '').trim(),
    correo: String(datos.correo ?? '').trim().toLowerCase(),
    comuna: String(datos.comuna ?? '').trim(),
    actividad_providencia: String(datos.actividad_providencia ?? '').trim(),
    celular: formatearCelular(String(datos.celular ?? '')),
    ocupacion: String(datos.ocupacion ?? '').trim(),
    genero: String(datos.genero ?? '').trim(),
    edad: String(datos.edad ?? '').trim(),
    como_supo_hub: String(datos.como_supo_hub ?? '').trim(),
    como_supo_otro: String(datos.como_supo_otro ?? '').trim(),
  };
  const errores: Partial<Record<keyof DatosPerfil | 'password', string>> = {};

  if (valores.nombre_completo.length < 3) {
    errores.nombre_completo = 'Escribe tu nombre completo.';
  }
  if (!rutValido(valores.rut)) {
    errores.rut = 'RUT inválido. Usa el formato 12.345.678-5.';
  }
  if (!correoValido(valores.correo)) {
    errores.correo = 'Correo electrónico inválido.';
  }
  if (!COMUNAS_RM.includes(valores.comuna)) {
    errores.comuna = 'Selecciona una comuna de la Región Metropolitana.';
  }
  if (!ACTIVIDADES_PROVIDENCIA.some((a) => a.valor === valores.actividad_providencia)) {
    errores.actividad_providencia = 'Selecciona una opción válida.';
  }
  if (!celularValido(valores.celular)) {
    errores.celular = 'Celular inválido. Usa +56 9 XXXX XXXX.';
  }
  if (
    !OCUPACIONES.some((o) => o.valor === valores.ocupacion) &&
    (valores.ocupacion.length < 2 || valores.ocupacion.length > 120)
  ) {
    errores.ocupacion = 'Selecciona una opción o escribe tu carrera u ocupación.';
  }
  if (!GENEROS.some((g) => g.valor === valores.genero)) {
    errores.genero = 'Selecciona una opción válida.';
  }
  const edadNum = Number(valores.edad);
  if (!valores.edad || !Number.isInteger(edadNum) || edadNum < EDAD_MIN || edadNum > EDAD_MAX) {
    errores.edad = `Ingresa una edad entre ${EDAD_MIN} y ${EDAD_MAX} años.`;
  }
  if (!COMO_SUPO_HUB.some((c) => c.valor === valores.como_supo_hub)) {
    errores.como_supo_hub = 'Selecciona una opción válida.';
  } else if (valores.como_supo_hub === 'otro' && valores.como_supo_otro.trim().length < 3) {
    errores.como_supo_otro = 'Cuéntanos cómo supiste del Hub.';
  }

  return { errores, valores };
}
