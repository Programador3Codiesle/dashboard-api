import { Injectable } from '@nestjs/common';
import {
  FiltrarVinCampanasUseCase,
  type ArchivoFiltroVin,
  type ResultadoFiltroVin,
} from './use-cases/filtrar-vin-campanas.usecase';

@Injectable()
export class FiltroVinCampanasFacade {
  constructor(private readonly filtrar: FiltrarVinCampanasUseCase) {}

  ejecutar(
    perfilId: number,
    archivo: ArchivoFiltroVin,
  ): Promise<ResultadoFiltroVin> {
    return this.filtrar.execute(perfilId, archivo);
  }
}
