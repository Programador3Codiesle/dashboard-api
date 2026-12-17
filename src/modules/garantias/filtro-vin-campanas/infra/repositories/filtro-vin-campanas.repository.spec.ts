import { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { PrismaModule } from '../../../../../core/infra/prisma/prisma.module';
import { FiltroVinCampanasPrismaRepository } from './filtro-vin-campanas.prisma.repository';

const VIN = '1HGBH41JXMN109186';

describe('filtro temporal de vin campañas', () => {
  let app: INestApplication;
  let repo: FiltroVinCampanasPrismaRepository;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          envFilePath: ['.env.local', '.env'],
        }),
        PrismaModule,
      ],
      providers: [FiltroVinCampanasPrismaRepository],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    repo = app.get(FiltroVinCampanasPrismaRepository);
  });

  afterAll(async () => {
    await app?.close();
  });

  it('ejecuta el filtro del DBA sobre la tabla temporal', async () => {
    const filas = await repo.filtrar([
      { id: 'prueba-10', vin: VIN },
      { id: 'prueba-10', vin: `  ${VIN}  ` },
      { id: 'prueba-11', vin: 'CORTO' },
      { id: 'prueba-12', vin: '' },
    ]);

    expect(Array.isArray(filas)).toBe(true);
    for (const fila of filas) {
      expect(fila.vin.length).toBeGreaterThan(0);
      expect(['Vendido', 'Taller']).toContain(fila.tipoServicio);
    }
  }, 30_000);
});
