import { join } from 'path';

/** Tope del adjunto al crear un ticket. */
export const TICKET_ADJUNTO_MAX_BYTES = 5 * 1024 * 1024;

export const MSG_ADJUNTO_TICKET_PESADO =
  'El archivo es muy pesado. Supera el límite de 5 MB. Envíalo por correo a sistemas@codiesel.co';

export const MSG_ADJUNTO_TICKET_TIPO =
  'Tipo de archivo no permitido. Solo se permiten PNG, JPG, PDF y Excel.';

const MIME_IMAGEN_PDF = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
]);

export function extensionAdjuntoTicket(nombre: string): string {
  const base = nombre.split(/[/\\]/).pop() ?? '';
  const limpio = base.split('?')[0].split('#')[0];
  const punto = limpio.lastIndexOf('.');
  if (punto <= 0) return '';
  return limpio.slice(punto + 1).toLowerCase();
}

export function esExcelAdjuntoTicket(nombre: string): boolean {
  const ext = extensionAdjuntoTicket(nombre);
  return ext === 'xls' || ext === 'xlsx';
}

export type DestinoAdjuntoTicket =
  | { modo: 'redirect'; url: string }
  | { modo: 'descarga'; ruta: string; nombre: string }
  | { modo: 'descarga-remota'; url: string; nombre: string };

/** Excel se entrega como descarga. Imagen y PDF siguen redirigiendo a la vista. */
export function destinoAdjuntoTicket(input: {
  nombre: string;
  existeEnNueva: boolean;
  rutaNueva: string;
  urlNueva: string;
  urlLegado: string;
}): DestinoAdjuntoTicket {
  if (esExcelAdjuntoTicket(input.nombre)) {
    if (input.existeEnNueva) {
      return {
        modo: 'descarga',
        ruta: input.rutaNueva,
        nombre: input.nombre,
      };
    }
    return {
      modo: 'descarga-remota',
      url: input.urlLegado,
      nombre: input.nombre,
    };
  }
  return {
    modo: 'redirect',
    url: input.existeEnNueva ? input.urlNueva : input.urlLegado,
  };
}

export function adjuntoTicketPermitido(
  nombre: string,
  mimetype?: string,
): boolean {
  if (esExcelAdjuntoTicket(nombre)) return true;
  const mime = (mimetype ?? '').split(';')[0].trim().toLowerCase();
  return MIME_IMAGEN_PDF.has(mime);
}

/**
 * Nombre de archivo de tickets.img (legado: solo nombre;
 * Nest: /uploads/tickets/{nombre} o URL absoluta).
 */
export function nombreAdjuntoTicket(stored?: string | null): string | null {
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

export function rutaDiscoAdjuntoNueva(cwd: string, nombre: string): string {
  return join(cwd, 'public', 'uploads', 'tickets', nombre);
}

/** Dev: http://localhost:4000/uploads/tickets/x.jpg — Prod: …/postventa2/api/uploads/tickets/x.jpg */
export function urlAdjuntoNuevaApp(apiBase: string, nombre: string): string {
  const base = apiBase.replace(/\/+$/, '');
  return `${base}/uploads/tickets/${encodeURIComponent(nombre)}`;
}

/** Dev: http://localhost:8080/postventa/public/tickets/x — Prod: …/postventa/public/tickets/x */
export function urlAdjuntoLegado(
  legacyPostventaBase: string,
  nombre: string,
): string {
  const base = legacyPostventaBase.endsWith('/')
    ? legacyPostventaBase
    : `${legacyPostventaBase}/`;
  return `${base}public/tickets/${encodeURIComponent(nombre)}`;
}
