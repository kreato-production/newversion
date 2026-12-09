import { render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactElement, ReactNode } from 'react';
import CentrosLucro from './CentrosLucro';

const mocks = vi.hoisted(() => ({
  listCentrosLucro: vi.fn(),
  toast: vi.fn(),
}));

vi.mock('@/components/shared/PageComponents', () => ({
  PageHeader: (): null => null,
  SearchBar: (): null => null,
  DataCard: ({ children }: { children: ReactNode }): ReactElement => <div>{children}</div>,
  EmptyState: (): null => null,
}));
vi.mock('@/components/shared/ListActionBar', () => ({
  ListActionBar: ({ children }: { children: ReactNode }): ReactElement => <div>{children}</div>,
}));
vi.mock('@/components/shared/NewButton', () => ({ NewButton: (): null => null }));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: mocks.toast }) }));
vi.mock('@/hooks/useRecordNavigation', () => ({
  useRecordList: (): { openNew: () => void; openRecord: () => void } => ({
    openNew: () => undefined,
    openRecord: () => undefined,
  }),
}));
vi.mock('@/hooks/useFormListStyle', () => ({
  useFormListStyle: (): { stripeColor: string | null } => ({ stripeColor: null }),
}));
vi.mock('@/modules/parametrizacoes/parametrizacoes.api.repository', () => ({
  ApiParametrizacoesRepository: class {
    listCentrosLucro = mocks.listCentrosLucro;
  },
}));

describe('CentrosLucro', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listCentrosLucro.mockResolvedValue({
      data: [
        {
          id: 'without-unit',
          nome: 'Sem unidade',
          codigoExterno: '',
          descricao: '',
          status: 'Ativo',
          parentId: null,
          dataCadastro: '',
          usuarioCadastro: '',
          unidadeIds: [],
        },
        {
          id: 'with-unit',
          nome: 'Com unidade',
          codigoExterno: '',
          descricao: '',
          status: 'Ativo',
          parentId: null,
          dataCadastro: '',
          usuarioCadastro: '',
          unidadeIds: ['unit-1'],
        },
      ],
    });
  });

  it('shows a warning only for cost centers without a business unit', async () => {
    render(<CentrosLucro />);

    await waitFor(() => expect(screen.getByText('Sem unidade')).toBeInTheDocument());

    const warning = screen.getByRole('img', { name: 'Sem unidade de negócio associada' });
    const centerWithoutUnit = screen.getByText('Sem unidade').parentElement as HTMLElement;
    const centerWithUnit = screen.getByText('Com unidade').parentElement as HTMLElement;

    expect(within(centerWithoutUnit).getByRole('img')).toBe(warning);
    expect(within(centerWithUnit).queryByRole('img')).not.toBeInTheDocument();
    expect(warning).toHaveAttribute('title', 'Sem unidade de negócio associada');
  });
});
