import { apiRequest } from '@/lib/api/http';

// ─── Types ────────────────────────────────────────────────────────────────────

export type OrcamentoItem = {
  id: string;
  orcamentoId: string;
  categoria: 'recursos_tecnicos' | 'equipamentos' | 'despesas';
  itemNome: string;
  recursoId: string | null;
  jan: number;
  fev: number;
  mar: number;
  abr: number;
  mai: number;
  jun: number;
  jul: number;
  ago: number;
  set: number;
  out: number;
  nov: number;
  dez: number;
};

export type Orcamento = {
  id: string;
  unidadeId: string | null;
  unidadeNome: string;
  ano: number;
  descricao: string;
  total: number;
};

export type OrcamentoCentroValor = {
  id: string;
  tenantId: string;
  orcamentoId: string;
  centroLucroId: string;
  jan: number;
  fev: number;
  mar: number;
  abr: number;
  mai: number;
  jun: number;
  jul: number;
  ago: number;
  set: number;
  out: number;
  nov: number;
  dez: number;
};

export type OrcamentoComCentros = Orcamento & { valores: OrcamentoCentroValor[] };

export type SaveOrcamentoInput = {
  id?: string;
  unidadeId: string;
  ano: number;
  descricao?: string;
};

export type SaveOrcamentoCentroValorInput = {
  jan: number;
  fev: number;
  mar: number;
  abr: number;
  mai: number;
  jun: number;
  jul: number;
  ago: number;
  set: number;
  out: number;
  nov: number;
  dez: number;
};

export type OrcamentoListResponse = { data: Orcamento[]; total: number };

export type OrcamentoTotalAnual = {
  jan: number;
  fev: number;
  mar: number;
  abr: number;
  mai: number;
  jun: number;
  jul: number;
  ago: number;
  set: number;
  out: number;
  nov: number;
  dez: number;
  total: number;
};

export type OrcamentoItemResumo = {
  categoria: string;
  itemNome: string;
  jan: number;
  fev: number;
  mar: number;
  abr: number;
  mai: number;
  jun: number;
  jul: number;
  ago: number;
  set: number;
  out: number;
  nov: number;
  dez: number;
};

// ─── API ──────────────────────────────────────────────────────────────────────

export class ApiOrcamentoRepository {
  list(opts?: { limit?: number; offset?: number }): Promise<OrcamentoListResponse> {
    const qs = new URLSearchParams();
    if (opts?.limit) qs.set('limit', String(opts.limit));
    if (opts?.offset) qs.set('offset', String(opts.offset));
    return apiRequest(`/orcamento?${qs.toString()}`);
  }

  listLegado(): Promise<Orcamento[]> {
    return apiRequest('/orcamento/legado');
  }

  listByAno(ano: number, unidadeId?: string): Promise<Orcamento[]> {
    const qs = new URLSearchParams({ ano: String(ano) });
    if (unidadeId) qs.set('unidadeId', unidadeId);
    return apiRequest(`/orcamento/por-ano?${qs}`);
  }

  listTotaisPorAno(ano: number, unidadeId?: string): Promise<OrcamentoTotalAnual | null> {
    const qs = new URLSearchParams({ ano: String(ano) });
    if (unidadeId) qs.set('unidadeId', unidadeId);
    return apiRequest(`/orcamento/totais-por-ano?${qs}`);
  }

  listItensPorAno(ano: number): Promise<OrcamentoItemResumo[]> {
    return apiRequest(`/orcamento/itens-por-ano?ano=${ano}`);
  }

  getById(id: string): Promise<OrcamentoComCentros> {
    return apiRequest(`/orcamento/${id}`);
  }

  save(input: SaveOrcamentoInput): Promise<Orcamento> {
    if (input.id) {
      return apiRequest(`/orcamento/${input.id}`, {
        method: 'PUT',
        body: JSON.stringify(input),
      });
    }
    return apiRequest('/orcamento', { method: 'POST', body: JSON.stringify(input) });
  }

  remove(id: string): Promise<void> {
    return apiRequest(`/orcamento/${id}`, { method: 'DELETE' });
  }

  listLegacyItens(orcamentoId: string): Promise<OrcamentoItem[]> {
    return apiRequest(`/orcamento/legado/${orcamentoId}/itens`);
  }

  listCentroValores(orcamentoId: string): Promise<OrcamentoCentroValor[]> {
    return apiRequest(`/orcamento/${orcamentoId}/centros`);
  }

  saveCentroValor(
    orcamentoId: string,
    centroLucroId: string,
    input: SaveOrcamentoCentroValorInput,
  ): Promise<OrcamentoCentroValor> {
    return apiRequest(`/orcamento/${orcamentoId}/centros/${centroLucroId}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  }
}
