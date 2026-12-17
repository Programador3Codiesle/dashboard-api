export type ParVin = {
  id: string;
  vin: string;
};

export type FilaServicioVin = {
  vin: string;
  tipoServicio: string;
};

export abstract class IFiltroVinCampanasRepository {
  abstract filtrar(pares: ParVin[]): Promise<FilaServicioVin[]>;
}
