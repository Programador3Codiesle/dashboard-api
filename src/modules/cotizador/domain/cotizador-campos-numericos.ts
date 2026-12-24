import { BadRequestException } from '@nestjs/common';

const SOLO_DIGITOS = /^\d+$/;

function describirCaracteresInvalidos(valor: string): string {
  const hallazgos: string[] = [];
  if (valor.includes('-')) hallazgos.push('guiones');
  if (/\s/.test(valor)) hallazgos.push('espacios');
  if (valor.includes('.')) hallazgos.push('puntos');
  if (/[^\d\s.-]/.test(valor)) hallazgos.push('otros caracteres');
  return hallazgos.join(', ');
}

export function assertCampoBigIntCotizacion(
  valor: string | number | null | undefined,
  etiqueta: string,
): string {
  if (valor == null || String(valor).trim() === '') {
    throw new BadRequestException(
      `${etiqueta} es obligatorio y debe tener solo números. Si el DMS lo trae vacío o con guiones, espacios o puntos, corríjalo y actualice el dato en el DMS.`,
    );
  }

  const texto = String(valor).trim();
  if (!SOLO_DIGITOS.test(texto)) {
    const detalle = describirCaracteresInvalidos(texto);
    throw new BadRequestException(
      `${etiqueta} tiene ${detalle} (${texto}). Borre esos caracteres y deje solo números para cotizar. Después actualice el dato en el DMS para que llegue sin guiones, espacios ni puntos.`,
    );
  }

  return texto;
}
