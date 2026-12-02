import { TicketEntity } from '../../domain/ticket.entity';
import { nombreEncargadoVisible } from '../../application/asignar-encargado-tipo-soporte';

/** Colombia no tiene horario de verano. */
const OFFSET_COLOMBIA_MS = 5 * 60 * 60 * 1000;

/**
 * El legacy guarda SYSDATETIME() (reloj de Colombia) y no llena sede.
 * El driver lee ese datetime como si fuera UTC y la pantalla resta 5 horas.
 * Los tickets de esta intranet sí guardan un instante UTC y traen sede.
 */
export function fechaTicketDesdeSql(
  value: Date | string | null | undefined,
  relojLocalSql: boolean,
): Date | null {
  if (value == null || value === '') return null;
  const fecha = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(fecha.getTime())) return null;
  if (!relojLocalSql) return fecha;
  return new Date(fecha.getTime() + OFFSET_COLOMBIA_MS);
}

export function ticketGuardaRelojLocal(
  sede: string | null | undefined,
): boolean {
  return !(sede ?? '').trim();
}

export class TicketsMapper {
  static mapToEntity(r: any): TicketEntity {
    const relojLocal = ticketGuardaRelojLocal(r.sede);
    return new TicketEntity({
      id: Number(r.id),
      usuario_id: r.usuario,
      prioridad: r.prioridad,
      tipo_soporte: r.tipo_soporte,
      fecha_creacion:
        fechaTicketDesdeSql(r.fecha_creacion, relojLocal) ?? new Date(),
      fecha_respuesta: fechaTicketDesdeSql(r.fecha_respuesta, relojLocal),
      estado: r.estado,
      nombre_usuario: r.nombre_usuario,
      encargado_id: r.encargado != null ? Number(r.encargado) : undefined,
      nombre_encargado: nombreEncargadoVisible(r.encargado, r.nombre_encargado),
      empresa: r.idEmpresas,
      sede: r.sede || undefined,
      extension: r.extension || undefined,
    });
  }
}
