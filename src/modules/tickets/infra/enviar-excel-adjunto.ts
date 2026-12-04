import type { Response } from 'express';
import { extensionAdjuntoTicket } from '../application/adjunto-ticket';

function contentTypeExcel(nombre: string): string {
  return extensionAdjuntoTicket(nombre) === 'xls'
    ? 'application/vnd.ms-excel'
    : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
}

function contentDispositionAdjunto(nombre: string): string {
  const ascii = nombre.replace(/[^\x20-\x7E]/g, '_').replace(/["\\]/g, '');
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(nombre)}`;
}

/** Sirve un Excel que está en el legado, forzando descarga. */
export async function enviarExcelDesdeUrl(
  res: Response,
  url: string,
  nombre: string,
): Promise<void> {
  const upstream = await fetch(url);
  if (!upstream.ok) {
    res.status(404).json({ message: 'No se encontró el Excel' });
    return;
  }
  const bytes = Buffer.from(await upstream.arrayBuffer());
  res.status(200);
  res.setHeader('Content-Type', contentTypeExcel(nombre));
  res.setHeader('Content-Disposition', contentDispositionAdjunto(nombre));
  res.send(bytes);
}
