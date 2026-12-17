import { Workbook } from 'exceljs';
import { FiltroVinCampanasError } from '../../domain/filtro-vin-campanas.error';
import {
  IFiltroVinCampanasRepository,
  type FilaServicioVin,
  type ParVin,
} from '../../domain/filtro-vin-campanas.repository';
import { FiltrarVinCampanasUseCase } from './filtrar-vin-campanas.usecase';

const VIN = '1HGBH41JXMN109186';

class RepoFalso extends IFiltroVinCampanasRepository {
  recibidos: ParVin[] = [];
  respuesta: FilaServicioVin[] = [
    { vin: VIN, tipoServicio: 'Vendido' },
    { vin: 'corto', tipoServicio: 'Taller' },
  ];

  filtrar(pares: ParVin[]): Promise<FilaServicioVin[]> {
    this.recibidos = pares;
    return Promise.resolve(this.respuesta);
  }
}

async function archivo(): Promise<Buffer> {
  const workbook = new Workbook();
  const sheet = workbook.addWorksheet('Datos');
  sheet.addRow(['id', 'vin', 'nota']);
  sheet.addRow(['10', VIN, 'uno']);
  sheet.addRow(['10', VIN, 'dos']);
  sheet.addRow(['11', 'corto', 'tres']);
  return Buffer.from(await workbook.xlsx.writeBuffer());
}

describe('filtrar vin campañas', () => {
  it('manda todos los pares y devuelve vin con tipo de servicio', async () => {
    const repo = new RepoFalso();
    const caso = new FiltrarVinCampanasUseCase(repo);

    const resultado = await caso.execute(20, {
      nombre: 'campanas.XLSX',
      contenido: await archivo(),
    });

    expect(repo.recibidos).toEqual([
      { id: '10', vin: VIN },
      { id: '10', vin: VIN },
      { id: '11', vin: 'corto' },
    ]);
    expect(resultado.filasEntrada).toBe(3);
    expect(resultado.filasSalida).toBe(2);
    expect(resultado.nombre).toBe('filtro-vin-campanas.xlsx');

    const libro = new Workbook();
    await libro.xlsx.load(resultado.contenido as unknown as ArrayBuffer);
    const hoja = libro.worksheets[0];
    expect(hoja?.getRow(1).getCell(1).value).toBe('vin');
    expect(hoja?.getRow(1).getCell(2).value).toBe('Tipo_servicio');
    expect(hoja?.getRow(2).getCell(2).value).toBe('Vendido');
    expect(hoja?.getRow(3).getCell(2).value).toBe('Taller');

    await expect(
      caso.execute(1, {
        nombre: 'campanas.xlsx',
        contenido: await archivo(),
      }),
    ).resolves.toMatchObject({ filasEntrada: 3, filasSalida: 2 });
  });

  it('rechaza otro perfil, otra extensión y deja pasar el error de la consulta', async () => {
    const repo = new RepoFalso();
    repo.filtrar = () =>
      Promise.reject(
        new FiltroVinCampanasError(
          'consulta',
          'No se pudo filtrar el archivo.',
        ),
      );
    const caso = new FiltrarVinCampanasUseCase(repo);

    await expect(
      caso.execute(2, { nombre: 'a.xlsx', contenido: await archivo() }),
    ).rejects.toMatchObject({ codigo: 'permiso' });

    await expect(
      caso.execute(20, { nombre: 'a.xls', contenido: Buffer.from('x') }),
    ).rejects.toThrow(/xlsx/);

    await expect(
      caso.execute(20, { nombre: 'a.xlsx', contenido: await archivo() }),
    ).rejects.toMatchObject({ codigo: 'consulta' });
  });
});
