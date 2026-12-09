import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OrcamentoCentrosPanel } from './OrcamentoCentrosPanel';
import type { Orcamento } from '@/modules/financeiro/orcamento.api';

const mocks = vi.hoisted(() => ({
  listCentrosLucro: vi.fn(),
  listCentroValores: vi.fn(),
  saveCentroValor: vi.fn(),
  listUnidades: vi.fn(),
  toast: vi.fn(),
}));

vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: mocks.toast }) }));
vi.mock('@/modules/financeiro/orcamento.api', () => ({
  ApiOrcamentoRepository: class {
    listCentroValores = mocks.listCentroValores;
    saveCentroValor = mocks.saveCentroValor;
  },
}));
vi.mock('@/modules/parametrizacoes/parametrizacoes.api.repository', () => ({
  ApiParametrizacoesRepository: class {
    listCentrosLucro = mocks.listCentrosLucro;
  },
}));
vi.mock('@/modules/unidades/unidades.api.repository', () => ({
  ApiUnidadesRepository: class {
    list = mocks.listUnidades;
  },
}));

const orcamento = {
  id: 'budget-1',
  unidadeId: 'unit-1',
  unidadeNome: 'Unidade Norte',
  ano: 2027,
  descricao: '',
  total: 0,
} as Orcamento;

const savedValue = (id: string, centroLucroId: string, jan: number) => ({
  id,
  centroLucroId,
  jan,
  fev: 0,
  mar: 0,
  abr: 0,
  mai: 0,
  jun: 0,
  jul: 0,
  ago: 0,
  set: 0,
  out: 0,
  nov: 0,
  dez: 0,
});

describe('OrcamentoCentrosPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listCentrosLucro.mockResolvedValue({
      data: [
        {
          id: 'root',
          nome: 'Raiz',
          parentId: null,
          unidadeIds: [],
          codigoExterno: '',
          descricao: '',
          status: 'Ativo',
          dataCadastro: '',
          usuarioCadastro: '',
        },
        {
          id: 'leaf-1',
          nome: 'Folha A',
          parentId: 'root',
          unidadeIds: ['unit-1'],
          codigoExterno: '',
          descricao: '',
          status: 'Ativo',
          dataCadastro: '',
          usuarioCadastro: '',
        },
        {
          id: 'leaf-2',
          nome: 'Folha B',
          parentId: 'root',
          unidadeIds: ['unit-1'],
          codigoExterno: '',
          descricao: '',
          status: 'Ativo',
          dataCadastro: '',
          usuarioCadastro: '',
        },
        {
          id: 'other-unit',
          nome: 'Outra Unidade',
          parentId: null,
          unidadeIds: ['unit-2'],
          codigoExterno: '',
          descricao: '',
          status: 'Ativo',
          dataCadastro: '',
          usuarioCadastro: '',
        },
      ],
    });
    mocks.listCentroValores.mockResolvedValue([
      savedValue('value-1', 'leaf-1', 10),
      savedValue('value-2', 'leaf-2', 20),
    ]);
    mocks.saveCentroValor.mockResolvedValue(savedValue('value-1', 'leaf-1', 1234.56));
    mocks.listUnidades.mockResolvedValue([{ id: 'unit-1', nome: 'Unidade Norte', moeda: 'BRL' }]);
  });

  it('shows linked leaves, rolls their values up to parents, and saves decimal input', async () => {
    render(<OrcamentoCentrosPanel orcamento={orcamento} />);

    const leafInput = await screen.findByRole('textbox', { name: 'Folha A jan' });
    expect(leafInput).toHaveAttribute('type', 'text');
    expect(leafInput).toHaveAttribute('inputmode', 'decimal');
    expect(leafInput).toHaveValue('10');
    expect(screen.getByRole('textbox', { name: 'Folha B jan' })).toHaveValue('20');
    expect(screen.queryByText('Outra Unidade')).not.toBeInTheDocument();

    const parentRow = screen.getByRole('button', { name: 'Recolher Raiz' }).closest('tr');
    expect(parentRow).not.toBeNull();
    expect(within(parentRow as HTMLElement).getByText('30,00')).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Raiz jan' })).not.toBeInTheDocument();

    fireEvent.change(leafInput, { target: { value: '1.234,56' } });
    expect(leafInput).toHaveClass('bg-amber-100');
    fireEvent.click(screen.getByRole('button', { name: 'Salvar centro Folha A' }));

    await waitFor(() =>
      expect(mocks.saveCentroValor).toHaveBeenCalledWith(
        'budget-1',
        'leaf-1',
        expect.objectContaining({ jan: 1234.56, fev: 0 }),
      ),
    );
    await waitFor(() => expect(leafInput).not.toHaveClass('bg-amber-100'));
  });

  it('collapses descendants under a parent and restores them when expanded', async () => {
    render(<OrcamentoCentrosPanel orcamento={orcamento} />);

    const leafInput = await screen.findByRole('textbox', { name: 'Folha A jan' });
    fireEvent.change(leafInput, { target: { value: '11' } });
    expect(leafInput).toHaveClass('bg-amber-100');
    fireEvent.click(screen.getByRole('button', { name: 'Recolher Raiz' }));

    expect(screen.queryByRole('textbox', { name: 'Folha A jan' })).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Folha B jan' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Expandir Raiz' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Expandir Raiz' }));
    const restoredInput = await screen.findByRole('textbox', { name: 'Folha A jan' });
    expect(restoredInput).toHaveValue('11');
    expect(restoredInput).toHaveClass('bg-amber-100');
    expect(screen.getByRole('textbox', { name: 'Folha B jan' })).toBeInTheDocument();
  });
});
