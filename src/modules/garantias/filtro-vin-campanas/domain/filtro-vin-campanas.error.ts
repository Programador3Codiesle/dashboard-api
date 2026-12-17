export type CodigoFiltroVin = 'archivo' | 'consulta' | 'permiso';

export class FiltroVinCampanasError extends Error {
  constructor(
    readonly codigo: CodigoFiltroVin,
    message: string,
  ) {
    super(message);
    this.name = 'FiltroVinCampanasError';
  }
}
