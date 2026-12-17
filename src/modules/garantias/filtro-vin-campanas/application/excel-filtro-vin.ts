import { CellValue, Workbook, type Worksheet } from 'exceljs';
import { FiltroVinCampanasError } from '../domain/filtro-vin-campanas.error';

export const MAX_FILAS_FILTRO_VIN = 20_000;
export const MAX_ID_FILTRO_VIN = 100;
export const MAX_VIN_FILTRO_VIN = 50;
export const MAX_BYTES_FILTRO_VIN = 10 * 1024 * 1024;

export type CeldaFiltro = {
  vacia: boolean;
  valor: CellValue;
};

export type FilaFiltro = {
  id: string;
  vin: string;
  celdas: CeldaFiltro[];
};

export type LibroFiltroVin = {
  encabezado: CeldaFiltro[];
  filas: FilaFiltro[];
};

function miles(valor: number): string {
  return valor.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function valorPlano(value: CellValue): CellValue {
  if (value == null) return null;
  if (value instanceof Date) return value;
  if (typeof value !== 'object') return value;
  if ('richText' in value && Array.isArray(value.richText)) {
    return value.richText.map((parte) => parte.text ?? '').join('');
  }
  if ('result' in value) {
    return value.result == null ? null : valorPlano(value.result);
  }
  if ('text' in value && typeof value.text === 'string') {
    return value.text;
  }
  return null;
}

function esVacia(valor: CellValue): boolean {
  if (valor == null) return true;
  if (typeof valor === 'string') return valor.trim() === '';
  return false;
}

function leerCelda(valorOriginal: CellValue): CeldaFiltro {
  const valor = valorPlano(valorOriginal);
  if (esVacia(valor)) return { vacia: true, valor: null };
  return { vacia: false, valor };
}

function textoClave(
  valor: CellValue,
  fila: number,
  columna: 'id' | 'VIN',
): string {
  if (valor == null) return '';
  if (typeof valor === 'string') return valor.trim();
  if (typeof valor === 'number') {
    if (!Number.isFinite(valor) || !Number.isSafeInteger(valor)) {
      throw new FiltroVinCampanasError(
        'archivo',
        `La fila ${fila} tiene un ${columna} numérico que no se puede leer sin perder dígitos.`,
      );
    }
    return String(valor);
  }
  throw new FiltroVinCampanasError(
    'archivo',
    `La fila ${fila} tiene un ${columna} que no es texto ni número entero.`,
  );
}

function anchoHoja(sheet: Worksheet): number {
  let ancho = 0;
  sheet.eachRow((row) => {
    row.eachCell({ includeEmpty: false }, (_cell, col) => {
      if (col > ancho) ancho = col;
    });
  });
  return ancho;
}

function celdasFila(
  sheet: Worksheet,
  rowNumber: number,
  ancho: number,
): CeldaFiltro[] {
  const row = sheet.getRow(rowNumber);
  return Array.from({ length: ancho }, (_, indice) =>
    leerCelda(row.getCell(indice + 1).value),
  );
}

export async function leerExcelFiltroVin(
  buffer: Buffer,
  maxFilas = MAX_FILAS_FILTRO_VIN,
): Promise<LibroFiltroVin> {
  const workbook = new Workbook();
  try {
    await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
  } catch {
    throw new FiltroVinCampanasError('archivo', 'No se pudo leer el archivo.');
  }

  const sheet = workbook.worksheets[0];
  if (!sheet) {
    throw new FiltroVinCampanasError('archivo', 'No se pudo leer el archivo.');
  }

  const ancho = anchoHoja(sheet);
  if (ancho < 2) {
    throw new FiltroVinCampanasError(
      'archivo',
      'El archivo debe tener al menos las columnas id y VIN.',
    );
  }

  const encabezado = celdasFila(sheet, 1, ancho);
  const filas: FilaFiltro[] = [];

  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const celdas = Array.from({ length: ancho }, (_, indice) =>
      leerCelda(row.getCell(indice + 1).value),
    );
    if (celdas.every((celda) => celda.vacia)) return;

    const id = textoClave(celdas[0]?.valor ?? null, rowNumber, 'id');
    const vin = textoClave(celdas[1]?.valor ?? null, rowNumber, 'VIN');
    if (id.length > MAX_ID_FILTRO_VIN) {
      throw new FiltroVinCampanasError(
        'archivo',
        `La fila ${rowNumber} tiene un id de más de ${MAX_ID_FILTRO_VIN} caracteres.`,
      );
    }
    if (vin.length > MAX_VIN_FILTRO_VIN) {
      throw new FiltroVinCampanasError(
        'archivo',
        `La fila ${rowNumber} tiene un VIN de más de ${MAX_VIN_FILTRO_VIN} caracteres.`,
      );
    }

    filas.push({ id, vin, celdas });
    if (filas.length > maxFilas) {
      throw new FiltroVinCampanasError(
        'archivo',
        `El archivo supera las ${miles(maxFilas)} filas de datos.`,
      );
    }
  });

  if (filas.length === 0) {
    throw new FiltroVinCampanasError(
      'archivo',
      'El archivo no tiene filas de datos.',
    );
  }

  return { encabezado, filas };
}

export function clavePar(id: string, vin: string): string {
  return `${id.trim().toLowerCase()}\u0000${vin.trim().toLowerCase()}`;
}

export function filtrarFilas(
  filas: FilaFiltro[],
  pares: Array<{ id: string; vin: string }>,
): FilaFiltro[] {
  const vivos = new Set(pares.map((par) => clavePar(par.id, par.vin)));
  return filas.filter((fila) => vivos.has(clavePar(fila.id, fila.vin)));
}

export async function escribirExcelServicioVin(
  filas: Array<{ vin: string; tipoServicio: string }>,
): Promise<Buffer> {
  const workbook = new Workbook();
  const sheet = workbook.addWorksheet('Filtro');
  sheet.addRow(['vin', 'Tipo_servicio']);
  for (const fila of filas) {
    sheet.addRow([fila.vin, fila.tipoServicio]);
  }
  sheet.getColumn(1).width = 24;
  sheet.getColumn(2).width = 16;
  const salida = await workbook.xlsx.writeBuffer();
  return Buffer.from(salida);
}

export async function escribirExcelFiltroVin(
  encabezado: CeldaFiltro[],
  filas: FilaFiltro[],
): Promise<Buffer> {
  const workbook = new Workbook();
  const sheet = workbook.addWorksheet('Filtro');
  sheet.addRow(encabezado.map((celda) => celda.valor));
  for (const fila of filas) {
    sheet.addRow(fila.celdas.map((celda) => celda.valor));
  }
  const salida = await workbook.xlsx.writeBuffer();
  return Buffer.from(salida);
}
