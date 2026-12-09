import { z } from 'zod';
import type { SessionUser } from '../auth/auth.types.js';
import { AccessError, ensureSameTenant, resolveTenantId } from '../common/access.js';
import {
  OrcamentoUnidadeAnoConflictError,
  type OrcamentoRepository,
} from './orcamento.repository.js';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const emptyToNull = (v: unknown) => (typeof v === 'string' && v.trim() === '' ? null : v);
const optionalString = z.preprocess(emptyToNull, z.string().optional().nullable());
const monthValue = z.preprocess(
  (v) => (v === '' || v === null || v === undefined ? 0 : Number(v)),
  z.number().min(0),
);

// ─── Schemas ──────────────────────────────────────────────────────────────────

export const saveOrcamentoSchema = z.object({
  id: z.string().optional(),
  unidadeId: z.string().min(1),
  ano: z.preprocess((v) => Number(v), z.number().int().min(2000).max(2100)),
  descricao: optionalString,
});

export const saveOrcamentoCentroValorSchema = z.object({
  jan: monthValue, fev: monthValue, mar: monthValue, abr: monthValue,
  mai: monthValue, jun: monthValue, jul: monthValue, ago: monthValue,
  set: monthValue, out: monthValue, nov: monthValue, dez: monthValue,
});

export type SaveOrcamentoData = z.infer<typeof saveOrcamentoSchema>;
export type SaveOrcamentoCentroValorData = z.infer<typeof saveOrcamentoCentroValorSchema>;

// ─── Service ──────────────────────────────────────────────────────────────────

export class OrcamentoService {
  constructor(private readonly repo: OrcamentoRepository) {}

  async list(actor: SessionUser, opts?: { limit?: number; offset?: number }) {
    const tenantId = resolveTenantId(actor, actor.tenantId);
    const { data, total } = await this.repo.listByTenant(tenantId, opts);
    return { total, data: data.map(mapOrcamento) };
  }

  async listLegacy(actor: SessionUser) {
    const tenantId = resolveTenantId(actor, actor.tenantId);
    const data = await this.repo.listLegacyByTenant(tenantId);
    return data.map(mapOrcamento);
  }

  async findById(actor: SessionUser, id: string) {
    const tenantId = resolveTenantId(actor, actor.tenantId);
    const item = await this.repo.findById(id, tenantId);
    if (!item) return null;
    ensureSameTenant(actor, item.tenantId);
    return mapOrcamento(item);
  }

  async save(actor: SessionUser, input: SaveOrcamentoData) {
    const tenantId = resolveTenantId(actor, actor.tenantId);
    if (!(await this.repo.unidadeBelongsToTenant(input.unidadeId, tenantId))) {
      throw new AccessError('Unidade de negócio não encontrada para este tenant.', 403);
    }

    if (input.id) {
      const existing = await this.repo.findById(input.id, tenantId);
      if (!existing) throw new AccessError('Orçamento não encontrado.', 404);
      ensureSameTenant(actor, existing.tenantId);
      if (!existing.unidadeId) {
        throw new AccessError('Orçamentos globais antigos são somente leitura.', 409);
      }
    }

    const annualBudget = await this.repo.findByUnidadeAno(input.ano, input.unidadeId, tenantId);
    if (annualBudget && annualBudget.id !== input.id) {
      throw new AccessError('Já existe um orçamento para esta unidade e ano.', 409);
    }

    let record;
    try {
      record = await this.repo.save({
        id: input.id,
        tenantId,
        unidadeId: input.unidadeId,
        ano: input.ano,
        descricao: input.descricao,
        createdBy: actor.nome,
      });
    } catch (error) {
      if (error instanceof OrcamentoUnidadeAnoConflictError) {
        throw new AccessError('Já existe um orçamento para esta unidade e ano.', 409);
      }
      throw error;
    }
    return mapOrcamento(record);
  }

  async remove(actor: SessionUser, id: string) {
    const tenantId = resolveTenantId(actor, actor.tenantId);
    const existing = await this.repo.findById(id, tenantId);
    if (!existing) throw new AccessError('Orçamento não encontrado.', 404);
    ensureSameTenant(actor, existing.tenantId);
    if (!existing.unidadeId) {
      throw new AccessError('Orçamentos globais antigos são somente leitura.', 409);
    }
    await this.repo.remove(id, tenantId);
  }

  async listLegacyItens(actor: SessionUser, orcamentoId: string) {
    const tenantId = resolveTenantId(actor, actor.tenantId);
    const parent = await this.repo.findById(orcamentoId, tenantId);
    if (!parent) throw new AccessError('Orçamento legado não encontrado.', 404);
    ensureSameTenant(actor, parent.tenantId);
    if (parent.unidadeId) throw new AccessError('Orçamento não é legado.', 404);
    const itens = await this.repo.listLegacyItens(orcamentoId, tenantId);
    return itens.map(mapItem);
  }

  async listCentroValores(actor: SessionUser, orcamentoId: string) {
    const tenantId = resolveTenantId(actor, actor.tenantId);
    const budget = await this.repo.findById(orcamentoId, tenantId);
    if (!budget) throw new AccessError('Orçamento não encontrado.', 404);
    ensureSameTenant(actor, budget.tenantId);
    if (!budget.unidadeId) throw new AccessError('Orçamento legado não aceita novos valores.', 409);
    return this.repo.listCentroValores(orcamentoId, tenantId);
  }

  async saveCentroValor(
    actor: SessionUser,
    orcamentoId: string,
    centroLucroId: string,
    input: SaveOrcamentoCentroValorData,
  ) {
    const tenantId = resolveTenantId(actor, actor.tenantId);
    const budget = await this.repo.findById(orcamentoId, tenantId);
    if (!budget) throw new AccessError('Orçamento não encontrado.', 404);
    ensureSameTenant(actor, budget.tenantId);
    if (!budget.unidadeId) throw new AccessError('Orçamento legado não aceita novos valores.', 409);
    if (!(await this.repo.isCentroFolhaDaUnidade(centroLucroId, budget.unidadeId, tenantId))) {
      throw new AccessError(
        'Somente centros folha vinculados à unidade podem receber valores.',
        400,
      );
    }
    return this.repo.saveCentroValor({
      ...input,
      tenantId,
      orcamentoId,
      centroLucroId,
    });
  }

  async listByAno(actor: SessionUser, ano: number, unidadeId?: string) {
    const tenantId = resolveTenantId(actor, actor.tenantId);
    if (unidadeId && !(await this.repo.unidadeBelongsToTenant(unidadeId, tenantId))) {
      throw new AccessError('Unidade de negócio não encontrada para este tenant.', 403);
    }
    const list = await this.repo.listByAno(ano, tenantId, unidadeId);
    return list.map(mapOrcamento);
  }

  async listTotaisPorAno(actor: SessionUser, ano: number, unidadeId?: string) {
    const tenantId = resolveTenantId(actor, actor.tenantId);
    if (unidadeId && !(await this.repo.unidadeBelongsToTenant(unidadeId, tenantId))) {
      throw new AccessError('Unidade de negócio não encontrada para este tenant.', 403);
    }
    return this.repo.listTotaisPorAno(ano, tenantId, unidadeId);
  }

  async listItensPorAno(actor: SessionUser, ano: number) {
    const tenantId = resolveTenantId(actor, actor.tenantId);
    return this.repo.listItensPorAno(ano, tenantId);
  }

  async getOrcamentoComCentros(actor: SessionUser, id: string) {
    const tenantId = resolveTenantId(actor, actor.tenantId);
    const budget = await this.repo.findById(id, tenantId);
    if (!budget) return null;
    ensureSameTenant(actor, budget.tenantId);
    if (!budget.unidadeId) throw new AccessError('Orçamento legado não possui árvore de centros.', 409);
    const valores = await this.repo.listCentroValores(id, tenantId);
    return { ...mapOrcamento(budget), valores };
  }
}

// ─── Mappers ──────────────────────────────────────────────────────────────────

function mapOrcamento(r: NonNullable<Awaited<ReturnType<OrcamentoRepository['findById']>>>) {
  return {
    id: r.id,
    unidadeId: r.unidadeId,
    unidadeNome: r.unidadeNome ?? '',
    ano: r.ano,
    descricao: r.descricao ?? '',
    total: r.total ?? 0,
  };
}

function mapItem(r: Awaited<ReturnType<OrcamentoRepository['listLegacyItens']>>[number]) {
  return {
    id: r.id,
    orcamentoId: r.orcamentoId,
    categoria: r.categoria,
    itemNome: r.itemNome,
    recursoId: r.recursoId ?? null,
    jan: r.jan, fev: r.fev, mar: r.mar, abr: r.abr,
    mai: r.mai, jun: r.jun, jul: r.jul, ago: r.ago,
    set: r.set, out: r.out, nov: r.nov, dez: r.dez,
  };
}
