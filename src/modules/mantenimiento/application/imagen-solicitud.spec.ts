import {
  destinoImagenSolicitud,
  nombreImagenSolicitud,
  rutaDiscoImagenSolicitud,
  urlImagenSolicitudLegado,
  urlImagenSolicitudNueva,
  urlLegadoImagenSolicitud,
} from './imagen-solicitud';

describe('nombre de imagen de solicitud', () => {
  it('acepta el nombre suelto del legado', () => {
    expect(nombreImagenSolicitud('foto_puesto.jpg')).toBe('foto_puesto.jpg');
  });

  it('acepta la ruta de la app nueva', () => {
    expect(
      nombreImagenSolicitud(
        '/mantenimiento/solicitudes/1789391050655_foto.jpg',
      ),
    ).toBe('1789391050655_foto.jpg');
  });

  it('rechaza rutas que salen de la carpeta', () => {
    expect(
      nombreImagenSolicitud('/mantenimiento/solicitudes/../../x.png'),
    ).toBeNull();
    expect(nombreImagenSolicitud('')).toBeNull();
  });
});

describe('destino de la imagen', () => {
  const nombre = 'foto.jpg';
  const urlNueva = urlImagenSolicitudNueva('http://localhost:4000', nombre);
  const urlLegado = urlImagenSolicitudLegado(
    'http://localhost:8080/postventa/',
    nombre,
  );

  it('usa el archivo de la app nueva cuando está en disco', () => {
    expect(
      destinoImagenSolicitud({
        existeEnNueva: true,
        nombre,
        urlNueva,
        urlLegado,
      }),
    ).toEqual({ modo: 'redirect', url: urlNueva });
  });

  it('busca la imagen en el legado cuando el nombre es del PHP', () => {
    expect(
      destinoImagenSolicitud({
        existeEnNueva: false,
        nombre,
        urlNueva,
        urlLegado,
      }),
    ).toEqual({
      modo: 'redirect',
      url: 'http://localhost:8080/postventa/public/mantenimiento/solicitudes/foto.jpg',
    });
  });

  it('si la subió la app nueva y no está en este equipo, usa el servidor', () => {
    const archivo = '1789835778888_pulidora.jpg';
    expect(
      destinoImagenSolicitud({
        existeEnNueva: false,
        nombre: archivo,
        urlNueva: urlImagenSolicitudNueva('http://localhost:4000', archivo),
        urlLegado: urlImagenSolicitudLegado(
          'https://intranet.codiesel.co/postventa/',
          archivo,
        ),
      }),
    ).toEqual({
      modo: 'redirect',
      url: 'https://intranet.codiesel.co/postventa2/api/mantenimiento/solicitudes/1789835778888_pulidora.jpg',
    });
  });

  it('en local, si el XAMPP no tiene el archivo, usa la intranet', () => {
    expect(
      urlLegadoImagenSolicitud({
        legacyConfigBase: 'http://localhost:8080/postventa/',
        existeEnLegadoLocal: false,
        nombre,
      }),
    ).toBe(
      'https://intranet.codiesel.co/postventa/public/mantenimiento/solicitudes/foto.jpg',
    );
  });

  it('si el archivo está en el XAMPP, usa esa base', () => {
    expect(
      urlLegadoImagenSolicitud({
        legacyConfigBase: 'http://localhost:8080/postventa/',
        existeEnLegadoLocal: true,
        nombre,
      }),
    ).toBe(urlLegado);
  });

  it('guarda el archivo bajo public/mantenimiento/solicitudes', () => {
    expect(rutaDiscoImagenSolicitud('/app', nombre)).toMatch(
      /[/\\]public[/\\]mantenimiento[/\\]solicitudes[/\\]foto\.jpg$/,
    );
  });
});
