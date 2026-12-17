import { Module } from '@nestjs/common';
import { FiltroVinCampanasFacade } from '../application/filtro-vin-campanas.facade';
import { FiltrarVinCampanasUseCase } from '../application/use-cases/filtrar-vin-campanas.usecase';
import { IFiltroVinCampanasRepository } from '../domain/filtro-vin-campanas.repository';
import { FiltroVinCampanasController } from './filtro-vin-campanas.controller';
import { FiltroVinCampanasPrismaRepository } from './repositories/filtro-vin-campanas.prisma.repository';

@Module({
  controllers: [FiltroVinCampanasController],
  providers: [
    FiltroVinCampanasFacade,
    FiltrarVinCampanasUseCase,
    {
      provide: IFiltroVinCampanasRepository,
      useClass: FiltroVinCampanasPrismaRepository,
    },
  ],
})
export class FiltroVinCampanasModule {}
