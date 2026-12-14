import { join } from 'path';

export type DestinoImagenSolicitud = { modo: 'redirect'; url: string };

/**
 * Nombre guardado en sw de solicitudes (legado: solo el archivo;
 * Nest: public/mantenimiento/solicitudes/{nombre}).
 */
export function nombreImagenSolicitud(stored?: string | null): string | null {
  if (!stored?.trim()) return null;
  let s = stored.trim();
  if (/^https?:\/\//i.test(s)) {
    try {
      s = new URL(s).pathname;
    } catch {
      return null;
    }
  }
  s = s.replace(/\\/g, '/').split('?')[0].split('#')[0];
  let decoded = s;
  try {
    decoded = decodeURIComponent(s);
  } catch {
    decoded = s;
  }
  if (decoded.includes('..')) return null;
  const base = decoded.split('/').filter(Boolean).pop() ?? '';
  if (!base || base === '.' || /[\\/]/.test(base)) return null;
  return base;
}

export function rutaDiscoImagenSolicitud(cwd: string, nombre: string): string {
  return join(cwd, 'public', 'mantenimiento', 'solicitudes', nombre);
}

export function urlImagenSolicitudNueva(
  apiBase: string,
  nombre: string,
): string {
  const base = apiBase.replace(/\/+$/, '');
  return `${base}/mantenimiento/solicitudes/${encodeURIComponent(nombre)}`;
}

/** Archivos históricos de solicitudes viven en la intranet, no en el XAMPP local. */
export const URL_LEGADO_SOLICITUDES_PUBLICO =
  'https://intranet.codiesel.co/postventa/';

/** Fotos subidas por la app nueva y guardadas en el servidor. */
export const URL_NUEVA_SOLICITUDES_PUBLICA =
  'https://intranet.codiesel.co/postventa2/api';

/** Multer guarda Date.now() + "_" + nombre. El legado conserva el nombre original. */
export function esNombreImagenNueva(nombre: string): boolean {
  return /^\d{13}_/.test(nombre);
}

/** Legado: {base}public/mantenimiento/solicitudes/{archivo} */
export function urlImagenSolicitudLegado(
  legacyPostventaBase: string,
  nombre: string,
): string {
  const base = legacyPostventaBase.endsWith('/')
    ? legacyPostventaBase
    : `${legacyPostventaBase}/`;
  return `${base}public/mantenimiento/solicitudes/${encodeURIComponent(nombre)}`;
}

/**
 * Si el archivo está en el XAMPP local, usa esa base.
 * Si la base configurada es localhost y el archivo no está ahí,
 * los registros viejos apuntan a la intranet.
 */
export function urlLegadoImagenSolicitud(input: {
  legacyConfigBase: string;
  existeEnLegadoLocal: boolean;
  nombre: string;
}): string {
  if (input.existeEnLegadoLocal) {
    return urlImagenSolicitudLegado(input.legacyConfigBase, input.nombre);
  }
  const base = /localhost|127\.0\.0\.1/i.test(input.legacyConfigBase)
    ? URL_LEGADO_SOLICITUDES_PUBLICO
    : input.legacyConfigBase;
  return urlImagenSolicitudLegado(base, input.nombre);
}

export function destinoImagenSolicitud(input: {
  existeEnNueva: boolean;
  nombre: string;
  urlNueva: string;
  urlLegado: string;
}): DestinoImagenSolicitud {
  if (input.existeEnNueva) {
    return { modo: 'redirect', url: input.urlNueva };
  }
  if (esNombreImagenNueva(input.nombre)) {
    const local = /localhost|127\.0\.0\.1/i.test(input.urlNueva);
    return {
      modo: 'redirect',
      url: local
        ? urlImagenSolicitudNueva(URL_NUEVA_SOLICITUDES_PUBLICA, input.nombre)
        : input.urlNueva,
    };
  }
  return { modo: 'redirect', url: input.urlLegado };
}
