/** SPRINT-22 (Financeiro): Orçamento header + monthly cost centers, Contas a Pagar body. */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OrcamentoFormBody } from '@/components/financeiro/OrcamentoFormBody';
import { ContaPagarFormBody } from '@/components/financeiro/ContaPagarFormBody';
import type { Orcamento } from '@/modules/financeiro/orcamento.api';

vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock('@/components/financeiro/OrcamentoCentrosPanel', () => ({
  OrcamentoCentrosPanel: ({ orcamento }: { orcamento: Orcamento }) => (
    <div>centros de {orcamento.id}</div>
  ),
}));
vi.mock('@/components/shared/SearchableSelect', () => ({
  SearchableSelect: ({
    options,
    onValueChange,
  }: {
    options: Array<{ value: string; label: string }>;
    onValueChange: (v: string) => void;
  }) => (
    <select aria-label="centro" onChange={(e) => onValueChange(e.target.value)}>
      <option value="">-</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  ),
}));
vi.mock('@/modules/parametrizacoes/parametrizacoes.api.repository', () => ({
  ApiParametrizacoesRepository: class {
    listCentrosLucro = vi.fn().mockResolvedValue({ data: [{ id: 'c1', nome: 'Centro Norte' }] });
    listStatusContasPagar = vi.fn().mockResolvedValue({ data: [] });
    listCategoriasDespesa = vi.fn().mockResolvedValue({ data: [] });
    listFormasPagamento = vi.fn().mockResolvedValue({ data: [] });
    listTiposDocumentosFinanceiro = vi.fn().mockResolvedValue({ data: [] });
  },
}));
vi.mock('@/modules/fornecedores/fornecedores.api.repository', () => ({
  ApiFornecedoresRepository: class {
    list = vi.fn().mockResolvedValue([]);
  },
}));
vi.mock('@/modules/unidades/unidades.api.repository', () => ({
  ApiUnidadesRepository: class {
    list = vi.fn().mockResolvedValue([{ id: 'u1', nome: 'Unidade Norte', moeda: 'BRL' }]);
  },
}));

const ORCAMENTO = {
  id: 'o1',
  unidadeId: 'u1',
  unidadeNome: 'Unidade Norte',
  ano: 2026,
  descricao: 'Plano anual',
} as Orcamento;

const submit = (formId: string) => (
  <button type="submit" form={formId}>
    salvar
  </button>
);

describe('OrcamentoFormBody', () => {
  beforeEach(() => {
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      value: vi.fn(),
    });
  });

  it('na inclusao mostra so o cabecalho e envia unidade e ano', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <>
        <OrcamentoFormBody formId="orc" data={null} readOnly={false} onSubmit={onSubmit} />
        {submit('orc')}
      </>,
    );

    expect(screen.queryByText(/centros de/)).not.toBeInTheDocument();
    expect(screen.queryByText('Centro de custo')).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByRole('combobox')[0]).toBeEnabled());
    fireEvent.click(screen.getAllByRole('combobox')[0]);
    fireEvent.click(await screen.findByRole('option', { name: 'Unidade Norte' }));
    fireEvent.change(screen.getByPlaceholderText('Descrição opcional...'), {
      target: { value: 'Novo' },
    });
    fireEvent.click(screen.getByText('salvar'));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          unidadeId: 'u1',
          descricao: 'Novo',
          ano: new Date().getFullYear(),
        }),
      ),
    );
  });

  it('na edicao mostra os centros do orcamento abaixo do cabecalho', () => {
    render(<OrcamentoFormBody formId="orc" data={ORCAMENTO} readOnly={false} onSubmit={vi.fn()} />);
    expect(screen.getByText('centros de o1')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Plano anual')).toBeInTheDocument();
  });
});

describe('ContaPagarFormBody', () => {
  beforeEach(() => vi.clearAllMocks());

  it('em somente leitura nao envia', async () => {
    const onSubmit = vi.fn();
    render(
      <>
        <ContaPagarFormBody formId="cp" data={null} readOnly onSubmit={onSubmit} />
        {submit('cp')}
      </>,
    );
    fireEvent.click(screen.getByText('salvar'));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
