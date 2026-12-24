import { BadRequestException } from '@nestjs/common';
import { assertCampoBigIntCotizacion } from './cotizador-campos-numericos';

describe('assertCampoBigIntCotizacion', () => {
  it('acepta un valor con solo dígitos', () => {
    expect(
      assertCampoBigIntCotizacion('3006088516', 'El teléfono del cliente'),
    ).toBe('3006088516');
    expect(
      assertCampoBigIntCotizacion(860002304, 'El documento del cliente'),
    ).toBe('860002304');
  });

  it('rechaza guiones con el mensaje para el asesor', () => {
    expect(() =>
      assertCampoBigIntCotizacion('300000000-', 'El teléfono del cliente'),
    ).toThrow(BadRequestException);
    expect(() =>
      assertCampoBigIntCotizacion('300000000-', 'El teléfono del cliente'),
    ).toThrow(/guiones/);
    expect(() =>
      assertCampoBigIntCotizacion('300000000-', 'El teléfono del cliente'),
    ).toThrow(/DMS/);
  });

  it('rechaza espacios y puntos', () => {
    expect(() =>
      assertCampoBigIntCotizacion('300 608 8516', 'El teléfono del cliente'),
    ).toThrow(/espacios/);
    expect(() =>
      assertCampoBigIntCotizacion('900.659.017', 'El documento del cliente'),
    ).toThrow(/puntos/);
  });

  it('rechaza vacío', () => {
    expect(() =>
      assertCampoBigIntCotizacion('  ', 'El teléfono del cliente'),
    ).toThrow(/obligatorio/);
  });
});
