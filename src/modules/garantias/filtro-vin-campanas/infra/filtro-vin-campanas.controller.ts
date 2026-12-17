import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  Controller,
  ExceptionFilter,
  ForbiddenException,
  Post,
  Req,
  Res,
  StreamableFile,
  UploadedFile,
  UseFilters,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { memoryStorage, MulterError } from 'multer';
import { JwtAuthGuard } from '../../../auth/infra/jwt-auth.guard';
import { FiltroVinCampanasError } from '../domain/filtro-vin-campanas.error';
import { FiltroVinCampanasFacade } from '../application/filtro-vin-campanas.facade';
import { MAX_BYTES_FILTRO_VIN } from '../application/excel-filtro-vin';

type RequestFiltro = {
  user?: { role?: string | number };
};

@Catch(MulterError)
export class FiltroVinArchivoFilter implements ExceptionFilter {
  catch(exception: MulterError, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const message =
      exception.code === 'LIMIT_FILE_SIZE'
        ? 'El archivo pesa más de 10 MB.'
        : 'No se pudo leer el archivo.';
    response.status(400).json({ message });
  }
}

@Controller('garantias/filtro-vin-campanas')
@UseGuards(JwtAuthGuard)
@UseFilters(FiltroVinArchivoFilter)
export class FiltroVinCampanasController {
  constructor(private readonly facade: FiltroVinCampanasFacade) {}

  @Post()
  @UseInterceptors(
    FileInterceptor('excel', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_BYTES_FILTRO_VIN },
    }),
  )
  async filtrar(
    @Req() req: RequestFiltro,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    if (!file?.buffer) {
      throw new BadRequestException('Selecciona un archivo xlsx.');
    }

    try {
      const resultado = await this.facade.ejecutar(Number(req.user?.role), {
        nombre: file.originalname,
        contenido: file.buffer,
      });
      res.setHeader('X-Filas-Entrada', String(resultado.filasEntrada));
      res.setHeader('X-Filas-Salida', String(resultado.filasSalida));
      return new StreamableFile(resultado.contenido, {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        disposition: `attachment; filename="${resultado.nombre}"`,
      });
    } catch (error) {
      if (error instanceof FiltroVinCampanasError) {
        if (error.codigo === 'permiso') {
          throw new ForbiddenException(error.message);
        }
        throw new BadRequestException(error.message);
      }
      throw error;
    }
  }
}
