import { describe, expect, it } from 'vitest';
import { escalaAplicaNoDia } from './recursos-humanos.availability';
import type { Escala } from './recursos-humanos.types';

describe('escalaAplicaNoDia', () => {
  it('considers weekdays when a legacy schedule has no weekdays configured', () => {
    const escala: Pick<Escala, 'dataInicio' | 'dataFim' | 'diasSemana'> = {
      dataInicio: '2027-01-01',
      dataFim: '2027-01-31',
      diasSemana: [],
    };

    expect(escalaAplicaNoDia(escala, '2027-01-04')).toBe(true);
    expect(escalaAplicaNoDia(escala, '2027-01-09')).toBe(false);
  });

  it('honors configured weekdays and the schedule date range', () => {
    const escala: Pick<Escala, 'dataInicio' | 'dataFim' | 'diasSemana'> = {
      dataInicio: '2027-01-04',
      dataFim: '2027-01-08',
      diasSemana: [1, 3],
    };

    expect(escalaAplicaNoDia(escala, '2027-01-04')).toBe(true);
    expect(escalaAplicaNoDia(escala, '2027-01-05')).toBe(false);
    expect(escalaAplicaNoDia(escala, '2027-01-11')).toBe(false);
  });
});
