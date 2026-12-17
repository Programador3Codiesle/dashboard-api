import { Injectable } from '@nestjs/common';
import { FiltroVinCampanasError } from '../../domain/filtro-vin-campanas.error';
import {
  IFiltroVinCampanasRepository,
  type ParVin,
} from '../../domain/filtro-vin-campanas.repository';
import {
  MAX_BYTES_FILTRO_VIN,
  escribirExcelServicioVin,
  leerExcelFiltroVin,
} from '../excel-filtro-vin';

const PERFIL_ADMINISTRADOR = 1;
const PERFIL_GARANTIAS = 11;
const PERFIL_DEVELOPER = 20;

export type ArchivoFiltroVin = {
  nombre: string;
  contenido: Buffer;
};

export type ResultadoFiltroVin = {
  contenido: Buffer;
  filasEntrada: number;
  filasSalida: number;
  nombre: string;
};

@Injectable()
export class FiltrarVinCampanasUseCase {
  constructor(private readonly repo: IFiltroVinCampanasRepository) {}

  async execute(
    perfilId: number,
    archivo: ArchivoFiltroVin,
  ): Promise<ResultadoFiltroVin> {
    if (
      perfilId !== PERFIL_ADMINISTRADOR &&
      perfilId !== PERFIL_GARANTIAS &&
      perfilId !== PERFIL_DEVELOPER
    ) {
      throw new FiltroVinCampanasError(
        'permiso',
        'No tienes permiso para filtrar VIN.',
      );
    }

    const nombre = archivo.nombre.trim().toLowerCase();
    if (!nombre.endsWith('.xlsx')) {
      throw new FiltroVinCampanasError('archivo', 'El archivo debe ser xlsx.');
    }
    if (archivo.contenido.length > MAX_BYTES_FILTRO_VIN) {
      throw new FiltroVinCampanasError(
        'archivo',
        'El archivo pesa más de 10 MB.',
      );
    }

    const libro = await leerExcelFiltroVin(archivo.contenido);
    const pares: ParVin[] = libro.filas.map((fila) => ({
      id: fila.id,
      vin: fila.vin,
    }));
    const coincidencias = await this.repo.filtrar(pares);
    const contenido = await escribirExcelServicioVin(coincidencias);

    return {
      contenido,
      filasEntrada: pares.length,
      filasSalida: coincidencias.length,
      nombre: 'filtro-vin-campanas.xlsx',
    };
  }
}
