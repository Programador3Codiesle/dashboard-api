import {
  MSG_ADJUNTO_TICKET_PESADO,
  adjuntoTicketPermitido,
  destinoAdjuntoTicket,
  esExcelAdjuntoTicket,
  nombreAdjuntoTicket,
  rutaDiscoAdjuntoNueva,
  urlAdjuntoLegado,
  urlAdjuntoNuevaApp,
} from './adjunto-ticket';

describe('adjunto permitido', () => {
  it('acepta excel por extensión aunque el navegador mande un mime genérico', () => {
    expect(esExcelAdjuntoTicket('ventas.XLSX')).toBe(true);
    expect(
      adjuntoTicketPermitido('ventas.XLSX', 'application/octet-stream'),
    ).toBe(true);
    expect(
      adjuntoTicketPermitido('libro.xls', 'application/vnd.ms-excel'),
    ).toBe(true);
  });

  it('sigue aceptando png, jpg y pdf', () => {
    expect(adjuntoTicketPermitido('foto.PNG', 'image/png')).toBe(true);
    expect(adjuntoTicketPermitido('scan.pdf', 'application/pdf')).toBe(true);
  });

  it('rechaza excel con macros y otros tipos', () => {
    expect(esExcelAdjuntoTicket('macro.xlsm')).toBe(false);
    expect(
      adjuntoTicketPermitido('macro.xlsm', 'application/octet-stream'),
    ).toBe(false);
    expect(
      adjuntoTicketPermitido('notas.docx', 'application/octet-stream'),
    ).toBe(false);
  });

  it('el aviso de archivo pesado indica el correo de sistemas', () => {
    expect(MSG_ADJUNTO_TICKET_PESADO).toContain('sistemas@codiesel.co');
    expect(MSG_ADJUNTO_TICKET_PESADO).toContain('5 MB');
  });
});

describe('destino del adjunto', () => {
  const base = {
    existeEnNueva: true,
    rutaNueva: '/app/public/uploads/tickets/reporte.xlsx',
    urlNueva: 'http://localhost:4000/uploads/tickets/reporte.xlsx',
    urlLegado: 'http://localhost:8080/postventa/public/tickets/reporte.xlsx',
  };

  it('entrega el excel local como descarga', () => {
    expect(destinoAdjuntoTicket({ ...base, nombre: 'reporte.xlsx' })).toEqual({
      modo: 'descarga',
      ruta: base.rutaNueva,
      nombre: 'reporte.xlsx',
    });
  });

  it('pide el excel legado para descargarlo sin abrirlo', () => {
    expect(
      destinoAdjuntoTicket({
        ...base,
        nombre: 'reporte.xls',
        existeEnNueva: false,
      }),
    ).toEqual({
      modo: 'descarga-remota',
      url: base.urlLegado,
      nombre: 'reporte.xls',
    });
  });

  it('deja la imagen y el pdf como redirección', () => {
    expect(destinoAdjuntoTicket({ ...base, nombre: 'foto.png' })).toEqual({
      modo: 'redirect',
      url: base.urlNueva,
    });
    expect(
      destinoAdjuntoTicket({
        ...base,
        nombre: 'scan.pdf',
        existeEnNueva: false,
      }),
    ).toEqual({
      modo: 'redirect',
      url: base.urlLegado,
    });
  });
});

describe('nombreAdjuntoTicket', () => {
  it('acepta nombre legado', () => {
    expect(
      nombreAdjuntoTicket('Captura_de_pantalla_2026-08-12_110405.png'),
    ).toBe('Captura_de_pantalla_2026-08-12_110405.png');
  });

  it('acepta ruta Nest /uploads/tickets/', () => {
    expect(
      nombreAdjuntoTicket('/uploads/tickets/1789391050655_icono-1.jpg'),
    ).toBe('1789391050655_icono-1.jpg');
  });

  it('acepta URL absoluta', () => {
    expect(
      nombreAdjuntoTicket(
        'https://intranet.codiesel.co/postventa2/api/uploads/tickets/1789391050655_icono-1.jpg',
      ),
    ).toBe('1789391050655_icono-1.jpg');
  });

  it('rechaza path traversal', () => {
    expect(nombreAdjuntoTicket('../etc/passwd')).toBeNull();
    expect(nombreAdjuntoTicket('/uploads/tickets/../../x.png')).toBeNull();
  });
});

describe('urls adjunto', () => {
  it('nueva en localhost', () => {
    expect(urlAdjuntoNuevaApp('http://localhost:4000', 'a.jpg')).toBe(
      'http://localhost:4000/uploads/tickets/a.jpg',
    );
  });

  it('nueva en producción /postventa2/api', () => {
    expect(
      urlAdjuntoNuevaApp(
        'https://intranet.codiesel.co/postventa2/api',
        '1789391050655_icono-1.jpg',
      ),
    ).toBe(
      'https://intranet.codiesel.co/postventa2/api/uploads/tickets/1789391050655_icono-1.jpg',
    );
  });

  it('legado en localhost', () => {
    expect(
      urlAdjuntoLegado(
        'http://localhost:8080/postventa/',
        'Captura_de_pantalla_2026-08-12_110405.png',
      ),
    ).toBe(
      'http://localhost:8080/postventa/public/tickets/Captura_de_pantalla_2026-08-12_110405.png',
    );
  });

  it('legado en producción /postventa', () => {
    expect(
      urlAdjuntoLegado(
        'https://intranet.codiesel.co/postventa/',
        'Captura_de_pantalla_2026-08-12_110405.png',
      ),
    ).toBe(
      'https://intranet.codiesel.co/postventa/public/tickets/Captura_de_pantalla_2026-08-12_110405.png',
    );
  });

  it('ruta disco bajo public/uploads/tickets', () => {
    const p = rutaDiscoAdjuntoNueva('/app', 'a.jpg');
    expect(p.replace(/\\/g, '/')).toMatch(
      /\/public\/uploads\/tickets\/a\.jpg$/,
    );
  });
});
