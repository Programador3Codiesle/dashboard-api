import { CellValue, Workbook } from 'exceljs';
import { FiltroVinCampanasError } from '../domain/filtro-vin-campanas.error';
import {
  escribirExcelFiltroVin,
  filtrarFilas,
  leerExcelFiltroVin,
} from './excel-filtro-vin';

const VIN = '1HGBH41JXMN109186';

async function libro(filas: CellValue[][]): Promise<Buffer> {
  const workbook = new Workbook();
  const sheet = workbook.addWorksheet('Datos');
  for (const fila of filas) sheet.addRow(fila);
  return Buffer.from(await workbook.xlsx.writeBuffer());
}

async function valores(buffer: Buffer): Promise<CellValue[][]> {
  const workbook = new Workbook();
  await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
  const sheet = workbook.worksheets[0];
  const filas: CellValue[][] = [];
  sheet.eachRow((row) => {
    const ancho = row.cellCount;
    filas.push(
      Array.from(
        { length: ancho },
        (_, indice) => row.getCell(indice + 1).value,
      ),
    );
  });
  return filas;
}

describe('excel del filtro vin', () => {
  const encabezado = ['id', 'vin', 'nota', 'cantidad'];

  it('conserva columnas, repetidos y el orden, y deja fuera lo que la consulta no devuelve', async () => {
    const fecha = new Date(2024, 0, 15);
    const buffer = await libro([
      encabezado,
      ['  Ab12  ', `  ${VIN.toLowerCase()}  `, 'primero', 3],
      [null, null, null, null],
      ['0123', 'corto', 'se queda cargado', 1.5],
      ['ab12', VIN, 'repetido', fecha],
      ['99', '', 'vin vacio', 'sigue'],
    ]);

    const leido = await leerExcelFiltroVin(buffer);
    expect(leido.filas.map((fila) => [fila.id, fila.vin])).toEqual([
      ['Ab12', VIN.toLowerCase()],
      ['0123', 'corto'],
      ['ab12', VIN],
      ['99', ''],
    ]);

    const salida = filtrarFilas(leido.filas, [
      { id: 'AB12', vin: VIN },
      { id: 'AB12', vin: VIN },
    ]);
    expect(salida).toHaveLength(2);
    expect(salida.map((fila) => fila.celdas[2]?.valor)).toEqual([
      'primero',
      'repetido',
    ]);

    const excel = await valores(
      await escribirExcelFiltroVin(leido.encabezado, salida),
    );
    expect(excel[0]).toEqual(encabezado);
    expect(excel[1]?.[0]).toBe('  Ab12  ');
    expect(excel[1]?.[2]).toBe('primero');
    expect(excel[1]?.[3]).toBe(3);
    expect(excel[2]?.[2]).toBe('repetido');
    expect(excel[2]?.[3]).toBeInstanceOf(Date);
    expect(excel).toHaveLength(3);
  });

  it('escribe el resultado de una fórmula y no la fórmula', async () => {
    const buffer = await libro([
      encabezado,
      ['1', VIN, { formula: '1+1', result: 2 }, 4],
    ]);
    const leido = await leerExcelFiltroVin(buffer);
    const excel = await valores(
      await escribirExcelFiltroVin(leido.encabezado, leido.filas),
    );
    expect(excel[1]?.[2]).toBe(2);
  });

  it('rechaza un id numérico que no cabe exacto, un decimal y un id largo', async () => {
    await expect(
      leerExcelFiltroVin(
        await libro([encabezado, [9007199254740992, VIN, 'x', 1]]),
      ),
    ).rejects.toBeInstanceOf(FiltroVinCampanasError);

    await expect(
      leerExcelFiltroVin(await libro([encabezado, [1.5, VIN, 'x', 1]])),
    ).rejects.toThrow(/numérico/);

    await expect(
      leerExcelFiltroVin(
        await libro([encabezado, ['a'.repeat(101), VIN, 'x', 1]]),
      ),
    ).rejects.toThrow(/más de 100/);
  });

  it('rechaza hoja corta, sin datos y con demasiadas filas', async () => {
    await expect(leerExcelFiltroVin(await libro([['solo']]))).rejects.toThrow(
      /id y VIN/,
    );
    await expect(leerExcelFiltroVin(await libro([encabezado]))).rejects.toThrow(
      /no tiene filas/,
    );
    await expect(
      leerExcelFiltroVin(
        await libro([encabezado, ['1', VIN, 'a', 1], ['2', VIN, 'b', 1]]),
        1,
      ),
    ).rejects.toThrow(/supera las 1 filas/);
  });

  it('ignora una segunda hoja y un archivo que no es xlsx', async () => {
    const workbook = new Workbook();
    const primera = workbook.addWorksheet('Uno');
    primera.addRow(encabezado);
    primera.addRow(['7', VIN, 'ok', 1]);
    const segunda = workbook.addWorksheet('Dos');
    segunda.addRow(encabezado);
    segunda.addRow(['8', 'corto', 'no', 1]);
    const leido = await leerExcelFiltroVin(
      Buffer.from(await workbook.xlsx.writeBuffer()),
    );
    expect(leido.filas).toHaveLength(1);
    expect(leido.filas[0]?.id).toBe('7');

    await expect(
      leerExcelFiltroVin(Buffer.from('no-es-excel')),
    ).rejects.toThrow(/No se pudo leer/);
  });

  it('con cero coincidencias deja solo el encabezado', async () => {
    const leido = await leerExcelFiltroVin(
      await libro([encabezado, ['1', 'corto', 'x', 1]]),
    );
    const excel = await valores(
      await escribirExcelFiltroVin(
        leido.encabezado,
        filtrarFilas(leido.filas, []),
      ),
    );
    expect(excel).toEqual([encabezado]);
  });
});
