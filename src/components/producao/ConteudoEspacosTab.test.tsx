import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ConteudoEspacosTab } from './ConteudoEspacosTab';

const api = vi.hoisted(() => ({
  listEspacos: vi.fn(),
  listAvailableEspacos: vi.fn(),
  listEspacoResources: vi.fn(),
  addEspacoResource: vi.fn(),
  updateEspacoResource: vi.fn(),
  removeEspacoResource: vi.fn(),
  updateEspaco: vi.fn(),
  addEspaco: vi.fn(),
  removeEspaco: vi.fn(),
}));
const toast = vi.hoisted(() => vi.fn());

vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast }) }));
vi.mock('@/modules/conteudos/conteudos-relacionamentos.api', () => ({
  conteudosRelacionamentosApi: api,
}));

describe('ConteudoEspacosTab', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.listEspacos.mockResolvedValue([
      {
        id: 'espaco-item-1',
        espacoId: 'espaco-1',
        espacoNome: 'Estúdio A',
        descricao: null,
        horaInicio: '09:00',
        horaFim: '12:02',
        data: '2027-04-01',
      },
    ]);
    api.listAvailableEspacos.mockResolvedValue([]);
    api.listEspacoResources.mockResolvedValue({
      items: [
        {
          id: 'recurso-item-1',
          recursoId: 'recurso-1',
          recursoNome: 'Operador de Câmera',
          valorHora: 100,
          quantidade: 1,
          horaInicio: '20:00',
          horaFim: '12:01',
          data: null,
          valorTotal: 0,
          descontoPercentual: 0,
          valorComDesconto: 0,
        },
      ],
      availableResources: [],
    });
  });

  it('calculates resource hours when the interval crosses midnight', async () => {
    render(<ConteudoEspacosTab conteudoId="conteudo-1" />);

    await screen.findByText('Estúdio A');
    expect(screen.getByText('3h 2min')).toBeInTheDocument();
    const spaceRow = screen.getByRole('row', { name: /Estúdio A/ });
    fireEvent.click(spaceRow.querySelector('button')!);

    fireEvent.click(await screen.findByRole('button', { name: 'Recursos Técnicos' }));

    await screen.findByText('Operador de Câmera');
    await waitFor(() => {
      expect(screen.getByText('16h 1min')).toBeInTheDocument();
      expect(screen.getByText('16.02')).toBeInTheDocument();
    });
  });
});
