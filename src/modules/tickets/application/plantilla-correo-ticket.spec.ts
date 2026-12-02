import {
  htmlRespuestasTicket,
  plantillaCorreoTicket,
} from './plantilla-correo-ticket';

describe('plantillaCorreoTicket', () => {
  it('copia el pie y el link Ver Ticket de plantillaCorreo.php', () => {
    const html = plantillaCorreoTicket({
      asunto: 'Toner agotado',
      ticketId: 120,
      respuestasHtml: '<div>x</div>',
      rutaTicket: 'https://intranet.codiesel.co/postventa2/dashboard/tickets',
    });
    expect(html).toContain('Toner agotado');
    expect(html).toContain('Ticket #120');
    expect(html).toContain(
      'Este correo es solo de carácter informativo. Por favor, no responda a este mensaje.',
    );
    expect(html).toContain('Ver ticket');
    expect(html).toContain(
      'href="https://intranet.codiesel.co/postventa2/dashboard/tickets"',
    );
  });
});

describe('htmlRespuestasTicket', () => {
  it('separa autor y mensaje, y escapa el texto', () => {
    const html = htmlRespuestasTicket('ANA: hola,<script>', (v) =>
      v.replace(/</g, '&lt;').replace(/>/g, '&gt;'),
    );
    expect(html).toContain('ANA');
    expect(html).toContain('hola');
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('<script>');
  });
});
