import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { existsSync } from 'fs';
import {
  getAppBaseUrl,
  getTicketsLegacyPostventaBaseUrl,
} from '../../../../core/config/env-urls';
import {
  destinoAdjuntoTicket,
  nombreAdjuntoTicket,
  rutaDiscoAdjuntoNueva,
  urlAdjuntoLegado,
  urlAdjuntoNuevaApp,
  type DestinoAdjuntoTicket,
} from '../adjunto-ticket';

@Injectable()
export class ResolverAdjuntoTicketUseCase {
  constructor(private readonly config: ConfigService) {}

  execute(stored?: string): DestinoAdjuntoTicket {
    const nombre = nombreAdjuntoTicket(stored);
    if (!nombre) {
      throw new BadRequestException('Archivo de ticket inválido');
    }
    const rutaNueva = rutaDiscoAdjuntoNueva(process.cwd(), nombre);
    return destinoAdjuntoTicket({
      nombre,
      existeEnNueva: existsSync(rutaNueva),
      rutaNueva,
      urlNueva: urlAdjuntoNuevaApp(getAppBaseUrl(this.config), nombre),
      urlLegado: urlAdjuntoLegado(
        getTicketsLegacyPostventaBaseUrl(this.config),
        nombre,
      ),
    });
  }
}
