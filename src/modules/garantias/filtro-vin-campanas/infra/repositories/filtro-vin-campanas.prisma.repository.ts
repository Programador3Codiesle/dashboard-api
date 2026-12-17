import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../../../core/infra/prisma/prisma.service';
import { FiltroVinCampanasError } from '../../domain/filtro-vin-campanas.error';
import {
  IFiltroVinCampanasRepository,
  type FilaServicioVin,
  type ParVin,
} from '../../domain/filtro-vin-campanas.repository';

function esRegistro(value: unknown): value is Record<string, unknown> {
  return value != null && typeof value === 'object' && !Array.isArray(value);
}

function comoLista(value: unknown): unknown[] {
  if (!Array.isArray(value)) return [];
  const lista: unknown[] = [];
  for (const item of value as unknown[]) lista.push(item);
  return lista;
}

function texto(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (typeof value === 'bigint') return value.toString();
  return '';
}

function campo(fila: Record<string, unknown>, nombre: string): unknown {
  const clave = Object.keys(fila).find((key) => key.toLowerCase() === nombre);
  return clave ? fila[clave] : null;
}

function leerFilas(rows: unknown): FilaServicioVin[] {
  return comoLista(rows).flatMap((fila) => {
    if (!esRegistro(fila)) return [];
    return [
      {
        vin: texto(campo(fila, 'vin')),
        tipoServicio: texto(campo(fila, 'tipo_servicio')),
      },
    ];
  });
}

@Injectable()
export class FiltroVinCampanasPrismaRepository extends IFiltroVinCampanasRepository {
  private readonly logger = new Logger(FiltroVinCampanasPrismaRepository.name);

  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async filtrar(pares: ParVin[]): Promise<FilaServicioVin[]> {
    try {
      const rows: unknown = await this.prisma.$queryRaw`
        SET NOCOUNT ON;
        CREATE TABLE #filtro_vin_campanas (
          id nvarchar(100) NOT NULL,
          vin nvarchar(50) NOT NULL
        );
        INSERT INTO #filtro_vin_campanas (id, vin)
        SELECT LTRIM(RTRIM(j.id)), LTRIM(RTRIM(j.vin))
        FROM OPENJSON(${JSON.stringify(pares)})
        WITH (
          id nvarchar(100) '$.id',
          vin nvarchar(50) '$.vin'
        ) j;

        SELECT DISTINCT fc.vin, CAST(N'Vendido' AS nvarchar(20)) AS Tipo_servicio
        FROM documentos_lin dl
        INNER JOIN #filtro_vin_campanas fc ON dl.codigo = fc.vin
        WHERE dl.sw = 1
          AND dl.cantidad_devuelta IS NULL
        UNION
        SELECT DISTINCT fc.vin, CAST(N'Taller' AS nvarchar(20)) AS Tipo_servicio
        FROM #filtro_vin_campanas fc
        INNER JOIN v_ultima_entrada_taller et ON fc.vin = et.serie
        LEFT JOIN documentos_lin dl ON et.serie = dl.codigo
        WHERE DATEDIFF(MONTH, et.Fecha_Ultima_Entrada, GETDATE()) <= 24
          AND dl.tipo IS NULL
        ORDER BY vin
      `;
      return leerFilas(rows);
    } catch (error) {
      if (error instanceof FiltroVinCampanasError) throw error;
      const detalle =
        error instanceof Error ? error.message : 'error desconocido';
      this.logger.error(`No se pudo filtrar la carga VIN: ${detalle}`);
      throw new FiltroVinCampanasError(
        'consulta',
        'No se pudo filtrar el archivo.',
      );
    }
  }
}
