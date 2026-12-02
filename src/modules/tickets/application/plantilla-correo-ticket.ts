/** Correo de respuesta de ticket. El texto sale de la misma cadena "NOMBRE: mensaje" del legacy. */
export function plantillaCorreoTicket(params: {
  asunto: string;
  ticketId?: number;
  respuestasHtml: string;
  rutaTicket: string;
}): string {
  const referencia =
    params.ticketId != null
      ? `Ticket #${params.ticketId}`
      : 'Respuesta de ticket';
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${referencia}</title>
</head>
<body style="margin:0;padding:0;background-color:#f3f4f6;font-family:Arial,Helvetica,sans-serif;color:#111827;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f3f4f6;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background-color:#ffffff;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;">
          <tr>
            <td style="background-color:#1f2937;padding:22px 28px;">
              <p style="margin:0 0 6px;font-size:12px;letter-spacing:0.04em;text-transform:uppercase;color:#d1d5db;">${referencia}</p>
              <p style="margin:0;font-size:20px;line-height:1.35;font-weight:bold;color:#ffffff;">${params.asunto}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 28px 8px;">
              <p style="margin:0 0 16px;font-size:15px;line-height:1.5;color:#374151;">Se registró una nueva respuesta en este ticket.</p>
              ${params.respuestasHtml}
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:8px 28px 28px;">
              <table role="presentation" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="background-color:#1f2937;border-radius:8px;">
                    <a href="${params.rutaTicket}" target="_blank" style="display:inline-block;padding:12px 22px;font-size:14px;font-weight:bold;color:#ffffff;text-decoration:none;">Ver ticket</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 28px;background-color:#f9fafb;border-top:1px solid #e5e7eb;">
              <p style="margin:0;font-size:12px;line-height:1.5;color:#6b7280;text-align:center;">Este correo es solo de carácter informativo. Por favor, no responda a este mensaje.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function htmlRespuestasTicket(
  respuesta: string | null,
  escapeHtml: (value: string) => string,
): string {
  return (respuesta || '')
    .split(',')
    .map((resp) => resp.trim())
    .filter(Boolean)
    .map((resp) => bloqueRespuesta(resp, escapeHtml))
    .join('');
}

function bloqueRespuesta(
  resp: string,
  escapeHtml: (value: string) => string,
): string {
  const separador = resp.indexOf(':');
  const autor = separador > 0 ? resp.slice(0, separador).trim() : '';
  const mensaje =
    separador > 0 ? resp.slice(separador + 1).trim() : resp.trim();
  const autorHtml = autor
    ? `<p style="margin:0 0 6px;font-size:12px;font-weight:bold;letter-spacing:0.03em;text-transform:uppercase;color:#6b7280;">${escapeHtml(autor)}</p>`
    : '';
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 12px;">
    <tr>
      <td style="padding:14px 16px;background-color:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;">
        ${autorHtml}
        <p style="margin:0;font-size:15px;line-height:1.5;color:#111827;">${escapeHtml(mensaje)}</p>
      </td>
    </tr>
  </table>`;
}
