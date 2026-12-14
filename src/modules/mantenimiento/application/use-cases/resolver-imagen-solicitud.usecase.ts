import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { existsSync } from 'fs';
import { join } from 'path';
import {
  getAppBaseUrl,
  getTicketsLegacyPostventaBaseUrl,
} from '../../../../core/config/env-urls';
import {
  destinoImagenSolicitud,
  nombreImagenSolicitud,
  rutaDiscoImagenSolicitud,
  urlImagenSolicitudNueva,
  urlLegadoImagenSolicitud,
  type DestinoImagenSolicitud,
} from '../imagen-solicitud';

const RUTA_SOLICITUDES_XAMPP = join(
  'C:',
  'xampp',
  'htdocs',
  'postventa',
  'public',
  'mantenimiento',
  'solicitudes',
);

@Injectable()
export class ResolverImagenSolicitudUseCase {
  constructor(private readonly config: ConfigService) {}

  execute(stored?: string): DestinoImagenSolicitud {
    const nombre = nombreImagenSolicitud(stored);
    if (!nombre) {
      throw new BadRequestException('Imagen de solicitud inválida');
    }
    const rutaNueva = rutaDiscoImagenSolicitud(process.cwd(), nombre);
    const legacyConfigBase = getTicketsLegacyPostventaBaseUrl(this.config);
    return destinoImagenSolicitud({
      existeEnNueva: existsSync(rutaNueva),
      nombre,
      urlNueva: urlImagenSolicitudNueva(getAppBaseUrl(this.config), nombre),
      urlLegado: urlLegadoImagenSolicitud({
        legacyConfigBase,
        existeEnLegadoLocal: existsSync(join(RUTA_SOLICITUDES_XAMPP, nombre)),
        nombre,
      }),
    });
  }
}
