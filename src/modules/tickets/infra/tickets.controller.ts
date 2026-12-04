import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  UseGuards,
  UseFilters,
  Req,
  Res,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { TicketFacade } from '../application/ticket.facade';
import { JwtAuthGuard } from '../../auth/infra/jwt-auth.guard';
import { readEmpresaIdFromCookie } from '../../../core/config/empresa-sesion';
import {
  CreateTicketDto,
  ReasignarTicketDto,
} from '../application/dto/create-ticket.dto';
import { reponderTicketDto } from '../application/dto/update-ticket.dto';
import type { Response } from 'express';
import { diskStorage } from 'multer';
import { join } from 'path';
import * as fs from 'fs';
import {
  MSG_ADJUNTO_TICKET_TIPO,
  TICKET_ADJUNTO_MAX_BYTES,
  adjuntoTicketPermitido,
} from '../application/adjunto-ticket';
import { enviarExcelDesdeUrl } from './enviar-excel-adjunto';
import { TicketAdjuntoPesoFilter } from './ticket-adjunto-peso.filter';

type TicketAuthRequest = {
  user?: { nit?: string | number; role?: string | number };
  cookies?: Record<string, string>;
};

@UseGuards(JwtAuthGuard)
@Controller('tickets')
export class TicketController {
  constructor(private readonly facade: TicketFacade) {}

  /**
   * Subida de adjuntos del ticket (multipart). Misma forma que el route de Next
   * eliminado: guarda en public/uploads/tickets y devuelve { status, url }.
   * Va detrás del mismo proxy /api que el resto de tickets.
   */
  @Post('upload')
  @UseFilters(TicketAdjuntoPesoFilter)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (_req, _file, cb) => {
          const uploadDir = join(process.cwd(), 'public', 'uploads', 'tickets');
          try {
            fs.mkdirSync(uploadDir, { recursive: true });
            cb(null, uploadDir);
          } catch (e) {
            cb(e as Error, uploadDir);
          }
        },
        filename: (_req, file, cb) => {
          const safeName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
          cb(null, `${Date.now()}_${safeName}`);
        },
      }),
      fileFilter: (_req, file, cb) => {
        if (!adjuntoTicketPermitido(file.originalname, file.mimetype)) {
          return cb(new BadRequestException(MSG_ADJUNTO_TICKET_TIPO), false);
        }
        cb(null, true);
      },
      limits: { fileSize: TICKET_ADJUNTO_MAX_BYTES },
    }),
  )
  upload(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No se recibió ningún archivo');
    }
    return {
      status: true,
      message: 'Archivo subido correctamente',
      url: `/uploads/tickets/${file.filename}`,
    };
  }

  @Post()
  create(@Body() dto: CreateTicketDto, @Req() req: TicketAuthRequest) {
    const nitSesion = Number(req.user?.nit);
    return this.facade.create({
      ...dto,
      usuario_id: Number.isFinite(nitSesion) ? nitSesion : dto.usuario_id,
    });
  }

  @Get('activos')
  getActivos(
    @Req() req: TicketAuthRequest,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const p = page ? parseInt(page, 10) : 1;
    const l = limit ? parseInt(limit, 10) : 50;
    return this.facade.getActivos(
      p,
      l,
      Number(req.user?.role),
      Number(req.user?.nit),
    );
  }

  @Get('finalizados')
  getFinalizados(
    @Req() req: TicketAuthRequest,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const p = page ? parseInt(page, 10) : 1;
    const l = limit ? parseInt(limit, 10) : 50;
    return this.facade.getFinalizados(
      p,
      l,
      Number(req.user?.role),
      Number(req.user?.nit),
    );
  }

  @Get('mis-tickets/:userId')
  getByUsuario(@Param('userId') userId: string) {
    return this.facade.getByUsuario(+userId);
  }

  /**
   * Imagen y PDF redirigen para verse en el navegador.
   * Excel se entrega como descarga, sin abrir otra ventana.
   */
  @Get('adjunto')
  async adjunto(@Query('file') file: string | undefined, @Res() res: Response) {
    const destino = this.facade.resolverAdjunto(file);
    if (destino.modo === 'descarga') {
      res.download(destino.ruta, destino.nombre);
      return;
    }
    if (destino.modo === 'descarga-remota') {
      await enviarExcelDesdeUrl(res, destino.url, destino.nombre);
      return;
    }
    res.redirect(302, destino.url);
  }

  @Get(':id')
  getTicket(@Param('id') id: string) {
    return this.facade.getTicket(+id);
  }

  @Put(':id/reasignar')
  reasignar(@Param('id') id: string, @Body() dto: ReasignarTicketDto) {
    return this.facade.reasignar(+id, dto);
  }

  @Put(':id/responder')
  addRespuesta(
    @Param('id') id: string,
    @Body() dto: reponderTicketDto,
    @Req() req: TicketAuthRequest,
  ) {
    return this.facade.addRespuesta(
      +id,
      dto,
      Number(req.user?.nit),
      readEmpresaIdFromCookie(req.cookies),
    );
  }
}
