import { Injectable } from '@nestjs/common';
import { assertCampoBigIntCotizacion } from '../../domain/cotizador-campos-numericos';
import {
  ICotizadorPesadosRepository,
  ManoObraCotizacionPesadosInput,
  NuevaCotizacionPesados,
  RepuestoCotizacionPesadosInput,
} from '../../domain/cotizador-pesados.repository';

export interface CrearCotizacionPesadosDTO {
  general: Omit<NuevaCotizacionPesados, 'fecha_creacion' | 'fecha_agenda'> & {
    fecha_creacion?: Date;
    fecha_agenda?: Date | null;
  };
  repuestos: RepuestoCotizacionPesadosInput[];
  manoObra: ManoObraCotizacionPesadosInput[];
}

@Injectable()
export class CrearCotizacionPesadosUseCase {
  constructor(private readonly repo: ICotizadorPesadosRepository) {}

  async execute(
    dto: CrearCotizacionPesadosDTO,
  ): Promise<{ idCotizacion: number }> {
    const generalToSave = {
      ...dto.general,
      nitCliente: assertCampoBigIntCotizacion(
        dto.general.nitCliente,
        'El documento del cliente',
      ),
      telfCliente: assertCampoBigIntCotizacion(
        dto.general.telfCliente,
        'El teléfono del cliente',
      ),
      usuario: assertCampoBigIntCotizacion(
        dto.general.usuario,
        'El usuario de la cotización',
      ),
    };

    const idCotizacion = await this.repo.crearCotizacion(generalToSave);
    await this.repo.agregarRepuestosCotizacion(idCotizacion, dto.repuestos);
    await this.repo.agregarManoObraCotizacion(idCotizacion, dto.manoObra);

    return { idCotizacion };
  }
}
