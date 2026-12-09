import type { Escala } from './recursos-humanos.types';

export function escalaAplicaNoDia(
  escala: Pick<Escala, 'dataInicio' | 'dataFim' | 'diasSemana'>,
  dayStr: string,
): boolean {
  const diaSemana = new Date(`${dayStr}T12:00:00`).getDay();
  const diasSemana = escala.diasSemana?.length ? escala.diasSemana : [1, 2, 3, 4, 5];

  return escala.dataInicio <= dayStr && escala.dataFim >= dayStr && diasSemana.includes(diaSemana);
}
