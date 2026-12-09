import { apiRequest } from '@/lib/api/http';

export type StatusGravacaoApiItem = {
  id: string;
  codigoExterno: string;
  nome: string;
  descricao: string;
  cor: string;
  isInicial: boolean;
  traducoes?: Record<string, string> | null;
  dataCadastro: string;
  usuarioCadastro: string;
};

export type StatusPlaneamentoApiItem = {
  id: string;
  codigoExterno: string;
  nome: string;
  descricao: string;
  cor: string;
  isInicial: boolean;
  traducoes?: Record<string, string> | null;
  dataCadastro: string;
  usuarioCadastro: string;
};

export type StatusTarefaApiItem = {
  id: string;
  codigo: string;
  nome: string;
  descricao: string;
  cor: string;
  isInicial: boolean;
  traducoes?: Record<string, string> | null;
  dataCadastro: string;
  usuarioCadastro: string;
};

export type StatusContaPagarApiItem = {
  id: string;
  codigoExterno: string;
  titulo: string;
  descricao: string;
  cor: string;
  isInicial: boolean;
  isBaixa: boolean;
  traducoes?: Record<string, string> | null;
  dataCadastro: string;
  usuarioCadastro: string;
};

export type FormaPagamentoApiItem = {
  id: string;
  codigoExterno: string;
  titulo: string;
  descricao: string;
  cor: string;
  isPadrao: boolean;
  traducoes?: Record<string, string> | null;
  dataCadastro: string;
  usuarioCadastro: string;
};

export type TipoDocumentoFinanceiroApiItem = {
  id: string;
  codigo_externo: string;
  titulo: string;
  descricao: string;
  cor: string | null;
  traducoes?: Record<string, string> | null;
  created_at: string;
  created_by: string;
};

export type TipoPagamentoApiItem = {
  id: string;
  codigo_externo: string;
  titulo: string;
  descricao: string;
  cor: string | null;
  traducoes?: Record<string, string> | null;
  created_at: string;
  created_by: string;
};

export type CategoriaDespesaApiItem = {
  id: string;
  codigo_externo: string;
  titulo: string;
  descricao: string;
  cor: string | null;
  traducoes?: Record<string, string> | null;
  created_at: string;
  created_by: string;
};

export type IncidenciaParametroApiItem = {
  id: string;
  codigo_externo: string;
  titulo: string;
  descricao: string;
  cor?: string | null;
  traducoes?: Record<string, string> | null;
  created_at: string;
  created_by: string;
};

export type CentroLucroApiItem = {
  id: string;
  codigoExterno: string;
  nome: string;
  descricao: string;
  status: 'Ativo' | 'Inativo';
  parentId: string | null;
  unidadeIds?: string[];
  traducoes?: Record<string, string> | null;
  dataCadastro: string;
  usuarioCadastro: string;
};

type ListResponse<T> = {
  data: T[];
};

type CentroLucroUnidadesResponse = {
  unidades: Array<{ id: string; nome: string }>;
  selectedUnidades: string[];
};

export class ApiParametrizacoesRepository {
  listStatusGravacao(): Promise<ListResponse<StatusGravacaoApiItem>> {
    return apiRequest('/parametrizacoes/status-gravacao');
  }

  getStatusGravacao(id: string): Promise<StatusGravacaoApiItem> {
    return apiRequest(`/parametrizacoes/status-gravacao/${id}`);
  }

  saveStatusGravacao(
    input: Partial<StatusGravacaoApiItem> & { nome: string },
  ): Promise<StatusGravacaoApiItem> {
    const path = input.id
      ? `/parametrizacoes/status-gravacao/${input.id}`
      : '/parametrizacoes/status-gravacao';
    const method = input.id ? 'PUT' : 'POST';

    return apiRequest(path, {
      method,
      body: JSON.stringify(input),
    });
  }

  toggleStatusGravacaoInicial(id: string, value: boolean): Promise<StatusGravacaoApiItem> {
    return apiRequest(`/parametrizacoes/status-gravacao/${id}/inicial`, {
      method: 'PATCH',
      body: JSON.stringify({ value }),
    });
  }

  removeStatusGravacao(id: string): Promise<void> {
    return apiRequest(`/parametrizacoes/status-gravacao/${id}`, { method: 'DELETE' });
  }

  listStatusPlaneamento(): Promise<ListResponse<StatusPlaneamentoApiItem>> {
    return apiRequest('/parametrizacoes/status-planeamento');
  }

  getStatusPlaneamento(id: string): Promise<StatusPlaneamentoApiItem> {
    return apiRequest(`/parametrizacoes/status-planeamento/${id}`);
  }

  saveStatusPlaneamento(
    input: Partial<StatusPlaneamentoApiItem> & { nome: string },
  ): Promise<StatusPlaneamentoApiItem> {
    const path = input.id
      ? `/parametrizacoes/status-planeamento/${input.id}`
      : '/parametrizacoes/status-planeamento';
    const method = input.id ? 'PUT' : 'POST';
    return apiRequest(path, { method, body: JSON.stringify(input) });
  }

  toggleStatusPlaneamentoInicial(id: string, value: boolean): Promise<StatusPlaneamentoApiItem> {
    return apiRequest(`/parametrizacoes/status-planeamento/${id}/inicial`, {
      method: 'PATCH',
      body: JSON.stringify({ value }),
    });
  }

  removeStatusPlaneamento(id: string): Promise<void> {
    return apiRequest(`/parametrizacoes/status-planeamento/${id}`, { method: 'DELETE' });
  }

  listStatusTarefa(): Promise<ListResponse<StatusTarefaApiItem>> {
    return apiRequest('/parametrizacoes/status-tarefa');
  }

  getStatusTarefa(id: string): Promise<StatusTarefaApiItem> {
    return apiRequest(`/parametrizacoes/status-tarefa/${id}`);
  }

  saveStatusTarefa(
    input: Partial<StatusTarefaApiItem> & { codigo: string; nome: string },
  ): Promise<StatusTarefaApiItem> {
    const path = input.id
      ? `/parametrizacoes/status-tarefa/${input.id}`
      : '/parametrizacoes/status-tarefa';
    const method = input.id ? 'PUT' : 'POST';

    return apiRequest(path, {
      method,
      body: JSON.stringify(input),
    });
  }

  toggleStatusTarefaInicial(id: string, value: boolean): Promise<StatusTarefaApiItem> {
    return apiRequest(`/parametrizacoes/status-tarefa/${id}/inicial`, {
      method: 'PATCH',
      body: JSON.stringify({ value }),
    });
  }

  removeStatusTarefa(id: string): Promise<void> {
    return apiRequest(`/parametrizacoes/status-tarefa/${id}`, { method: 'DELETE' });
  }

  getStatusContaPagar(id: string): Promise<StatusContaPagarApiItem> {
    return apiRequest(`/parametrizacoes/status-contas-pagar/${id}`);
  }

  listStatusContasPagar(): Promise<ListResponse<StatusContaPagarApiItem>> {
    return apiRequest('/parametrizacoes/status-contas-pagar');
  }

  saveStatusContaPagar(
    input: Partial<StatusContaPagarApiItem> & { titulo: string },
  ): Promise<StatusContaPagarApiItem> {
    const path = input.id
      ? `/parametrizacoes/status-contas-pagar/${input.id}`
      : '/parametrizacoes/status-contas-pagar';
    const method = input.id ? 'PUT' : 'POST';

    return apiRequest(path, {
      method,
      body: JSON.stringify({
        id: input.id,
        codigoExterno: input.codigoExterno,
        titulo: input.titulo,
        descricao: input.descricao,
        cor: input.cor,
        isInicial: input.isInicial,
        isBaixa: input.isBaixa,
        traducoes: input.traducoes,
      }),
    });
  }

  toggleStatusContaPagarInicial(id: string, value: boolean): Promise<StatusContaPagarApiItem> {
    return apiRequest(`/parametrizacoes/status-contas-pagar/${id}/inicial`, {
      method: 'PATCH',
      body: JSON.stringify({ value }),
    });
  }

  removeStatusContaPagar(id: string): Promise<void> {
    return apiRequest(`/parametrizacoes/status-contas-pagar/${id}`, { method: 'DELETE' });
  }

  getFormaPagamento(id: string): Promise<FormaPagamentoApiItem> {
    return apiRequest(`/parametrizacoes/formas-pagamento/${id}`);
  }

  listFormasPagamento(): Promise<ListResponse<FormaPagamentoApiItem>> {
    return apiRequest('/parametrizacoes/formas-pagamento');
  }

  saveFormaPagamento(
    input: Partial<FormaPagamentoApiItem> & { titulo: string },
  ): Promise<FormaPagamentoApiItem> {
    const path = input.id
      ? `/parametrizacoes/formas-pagamento/${input.id}`
      : '/parametrizacoes/formas-pagamento';
    const method = input.id ? 'PUT' : 'POST';

    return apiRequest(path, {
      method,
      body: JSON.stringify({
        id: input.id,
        codigoExterno: input.codigoExterno,
        titulo: input.titulo,
        descricao: input.descricao,
        cor: input.cor,
        isPadrao: input.isPadrao,
        traducoes: input.traducoes,
      }),
    });
  }

  toggleFormaPagamentoPadrao(id: string, value: boolean): Promise<FormaPagamentoApiItem> {
    return apiRequest(`/parametrizacoes/formas-pagamento/${id}/padrao`, {
      method: 'PATCH',
      body: JSON.stringify({ value }),
    });
  }

  removeFormaPagamento(id: string): Promise<void> {
    return apiRequest(`/parametrizacoes/formas-pagamento/${id}`, { method: 'DELETE' });
  }

  getTipoDocumentoFinanceiro(id: string): Promise<TipoDocumentoFinanceiroApiItem> {
    return apiRequest(`/parametrizacoes/tipos-documentos-financeiro/${id}`);
  }

  listTiposDocumentosFinanceiro(): Promise<ListResponse<TipoDocumentoFinanceiroApiItem>> {
    return apiRequest('/parametrizacoes/tipos-documentos-financeiro');
  }

  saveTipoDocumentoFinanceiro(
    input: Partial<TipoDocumentoFinanceiroApiItem> & { titulo: string },
  ): Promise<TipoDocumentoFinanceiroApiItem> {
    const path = input.id
      ? `/parametrizacoes/tipos-documentos-financeiro/${input.id}`
      : '/parametrizacoes/tipos-documentos-financeiro';
    const method = input.id ? 'PUT' : 'POST';

    return apiRequest(path, {
      method,
      body: JSON.stringify({
        id: input.id,
        codigoExterno: input.codigo_externo,
        titulo: input.titulo,
        descricao: input.descricao,
        cor: input.cor,
        traducoes: input.traducoes,
      }),
    });
  }

  removeTipoDocumentoFinanceiro(id: string): Promise<void> {
    return apiRequest(`/parametrizacoes/tipos-documentos-financeiro/${id}`, { method: 'DELETE' });
  }

  getTipoPagamento(id: string): Promise<TipoPagamentoApiItem> {
    return apiRequest(`/parametrizacoes/tipos-pagamento/${id}`);
  }

  listTiposPagamento(): Promise<ListResponse<TipoPagamentoApiItem>> {
    return apiRequest('/parametrizacoes/tipos-pagamento');
  }

  saveTipoPagamento(
    input: Partial<TipoPagamentoApiItem> & { titulo: string },
  ): Promise<TipoPagamentoApiItem> {
    const path = input.id
      ? `/parametrizacoes/tipos-pagamento/${input.id}`
      : '/parametrizacoes/tipos-pagamento';
    const method = input.id ? 'PUT' : 'POST';

    return apiRequest(path, {
      method,
      body: JSON.stringify({
        id: input.id,
        codigoExterno: input.codigo_externo,
        titulo: input.titulo,
        descricao: input.descricao,
        cor: input.cor,
        traducoes: input.traducoes,
      }),
    });
  }

  removeTipoPagamento(id: string): Promise<void> {
    return apiRequest(`/parametrizacoes/tipos-pagamento/${id}`, { method: 'DELETE' });
  }

  getCategoriaDespesa(id: string): Promise<CategoriaDespesaApiItem> {
    return apiRequest(`/parametrizacoes/categorias-despesa/${id}`);
  }

  listCategoriasDespesa(): Promise<ListResponse<CategoriaDespesaApiItem>> {
    return apiRequest('/parametrizacoes/categorias-despesa');
  }

  saveCategoriaDespesa(
    input: Partial<CategoriaDespesaApiItem> & { titulo: string },
  ): Promise<CategoriaDespesaApiItem> {
    const path = input.id
      ? `/parametrizacoes/categorias-despesa/${input.id}`
      : '/parametrizacoes/categorias-despesa';
    const method = input.id ? 'PUT' : 'POST';

    return apiRequest(path, {
      method,
      body: JSON.stringify({
        id: input.id,
        codigoExterno: input.codigo_externo,
        titulo: input.titulo,
        descricao: input.descricao,
        cor: input.cor,
        traducoes: input.traducoes,
      }),
    });
  }

  removeCategoriaDespesa(id: string): Promise<void> {
    return apiRequest(`/parametrizacoes/categorias-despesa/${id}`, { method: 'DELETE' });
  }

  listCategoriasIncidencia(): Promise<ListResponse<IncidenciaParametroApiItem>> {
    return apiRequest('/parametrizacoes/categorias-incidencia');
  }

  getCategoriaIncidencia(id: string): Promise<IncidenciaParametroApiItem> {
    return apiRequest(`/parametrizacoes/categorias-incidencia/${id}`);
  }

  saveCategoriaIncidencia(
    input: Partial<IncidenciaParametroApiItem> & { titulo: string },
  ): Promise<IncidenciaParametroApiItem> {
    const path = input.id
      ? `/parametrizacoes/categorias-incidencia/${input.id}`
      : '/parametrizacoes/categorias-incidencia';
    const method = input.id ? 'PUT' : 'POST';

    return apiRequest(path, {
      method,
      body: JSON.stringify({
        id: input.id,
        codigoExterno: input.codigo_externo,
        titulo: input.titulo,
        descricao: input.descricao,
        traducoes: input.traducoes,
      }),
    });
  }

  removeCategoriaIncidencia(id: string): Promise<void> {
    return apiRequest(`/parametrizacoes/categorias-incidencia/${id}`, { method: 'DELETE' });
  }

  listClassificacoesIncidencia(
    categoriaId: string,
  ): Promise<ListResponse<IncidenciaParametroApiItem>> {
    return apiRequest(`/parametrizacoes/categorias-incidencia/${categoriaId}/classificacoes`);
  }

  saveClassificacaoIncidencia(
    categoriaId: string,
    input: Partial<IncidenciaParametroApiItem> & { titulo: string },
  ): Promise<IncidenciaParametroApiItem> {
    const path = input.id
      ? `/parametrizacoes/categorias-incidencia/${categoriaId}/classificacoes/${input.id}`
      : `/parametrizacoes/categorias-incidencia/${categoriaId}/classificacoes`;
    const method = input.id ? 'PUT' : 'POST';

    return apiRequest(path, {
      method,
      body: JSON.stringify({
        id: input.id,
        codigoExterno: input.codigo_externo,
        titulo: input.titulo,
        descricao: input.descricao,
        traducoes: input.traducoes,
      }),
    });
  }

  removeClassificacaoIncidencia(categoriaId: string, classificacaoId: string): Promise<void> {
    return apiRequest(
      `/parametrizacoes/categorias-incidencia/${categoriaId}/classificacoes/${classificacaoId}`,
      { method: 'DELETE' },
    );
  }

  listSeveridadesIncidencia(): Promise<ListResponse<IncidenciaParametroApiItem>> {
    return apiRequest('/parametrizacoes/severidades-incidencia');
  }

  getSeveridadeIncidencia(id: string): Promise<IncidenciaParametroApiItem> {
    return apiRequest(`/parametrizacoes/severidades-incidencia/${id}`);
  }

  saveSeveridadeIncidencia(
    input: Partial<IncidenciaParametroApiItem> & { titulo: string; cor?: string | null },
  ): Promise<IncidenciaParametroApiItem> {
    const path = input.id
      ? `/parametrizacoes/severidades-incidencia/${input.id}`
      : '/parametrizacoes/severidades-incidencia';
    const method = input.id ? 'PUT' : 'POST';

    return apiRequest(path, {
      method,
      body: JSON.stringify({
        id: input.id,
        codigoExterno: input.codigo_externo,
        titulo: input.titulo,
        descricao: input.descricao,
        cor: input.cor,
        traducoes: input.traducoes,
      }),
    });
  }

  removeSeveridadeIncidencia(id: string): Promise<void> {
    return apiRequest(`/parametrizacoes/severidades-incidencia/${id}`, { method: 'DELETE' });
  }

  listImpactosIncidencia(): Promise<ListResponse<IncidenciaParametroApiItem>> {
    return apiRequest('/parametrizacoes/impactos-incidencia');
  }

  getImpactoIncidencia(id: string): Promise<IncidenciaParametroApiItem> {
    return apiRequest(`/parametrizacoes/impactos-incidencia/${id}`);
  }

  saveImpactoIncidencia(
    input: Partial<IncidenciaParametroApiItem> & { titulo: string },
  ): Promise<IncidenciaParametroApiItem> {
    const path = input.id
      ? `/parametrizacoes/impactos-incidencia/${input.id}`
      : '/parametrizacoes/impactos-incidencia';
    const method = input.id ? 'PUT' : 'POST';

    return apiRequest(path, {
      method,
      body: JSON.stringify({
        id: input.id,
        codigoExterno: input.codigo_externo,
        titulo: input.titulo,
        descricao: input.descricao,
        traducoes: input.traducoes,
      }),
    });
  }

  removeImpactoIncidencia(id: string): Promise<void> {
    return apiRequest(`/parametrizacoes/impactos-incidencia/${id}`, { method: 'DELETE' });
  }

  getCentroLucro(id: string): Promise<CentroLucroApiItem> {
    return apiRequest(`/parametrizacoes/centros-lucro/${id}`);
  }

  listCentrosLucro(): Promise<ListResponse<CentroLucroApiItem>> {
    return apiRequest('/parametrizacoes/centros-lucro');
  }

  saveCentroLucro(
    input: Partial<CentroLucroApiItem> & { nome: string },
  ): Promise<CentroLucroApiItem> {
    const path = input.id
      ? `/parametrizacoes/centros-lucro/${input.id}`
      : '/parametrizacoes/centros-lucro';
    const method = input.id ? 'PUT' : 'POST';

    return apiRequest(path, {
      method,
      body: JSON.stringify({
        id: input.id,
        codigoExterno: input.codigoExterno,
        nome: input.nome,
        descricao: input.descricao,
        status: input.status,
        parentId: input.parentId,
        traducoes: input.traducoes,
      }),
    });
  }

  removeCentroLucro(id: string): Promise<void> {
    return apiRequest(`/parametrizacoes/centros-lucro/${id}`, { method: 'DELETE' });
  }

  listCentroLucroUnidades(id: string): Promise<CentroLucroUnidadesResponse> {
    return apiRequest(`/parametrizacoes/centros-lucro/${id}/unidades`);
  }

  saveCentroLucroUnidades(id: string, unidadeIds: string[]): Promise<void> {
    return apiRequest(`/parametrizacoes/centros-lucro/${id}/unidades`, {
      method: 'PUT',
      body: JSON.stringify({ unidadeIds }),
    });
  }
}
