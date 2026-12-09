import { describe, expect, it } from 'vitest';
import type { SessionUser } from '../auth/auth.types.js';
import type {
  OrcamentoCentroValorRecord,
  OrcamentoItemRecord,
  OrcamentoRecord,
  OrcamentoRepository,
  OrcamentoTotalAnual,
  OrcamentoItemResumo,
  SaveOrcamentoCentroValorInput,
  SaveOrcamentoInput,
} from './orcamento.repository.js';
import { OrcamentoService, saveOrcamentoSchema } from './orcamento.service.js';

class InMemoryOrcamentoRepository implements OrcamentoRepository {
  private readonly records: OrcamentoRecord[] = [];
  allowCostCenterLeaf = true;

  async listByTenant(tenantId: string) {
    const data = this.records.filter((record) => record.tenantId === tenantId && record.unidadeId);
    return { data, total: data.length };
  }

  async listLegacyByTenant(tenantId: string) {
    return this.records.filter((record) => record.tenantId === tenantId && !record.unidadeId);
  }

  async findById(id: string, tenantId: string) {
    return this.records.find((record) => record.id === id && record.tenantId === tenantId) ?? null;
  }

  async findByUnidadeAno(ano: number, unidadeId: string, tenantId: string) {
    return (
      this.records.find(
        (record) =>
          record.ano === ano && record.unidadeId === unidadeId && record.tenantId === tenantId,
      ) ?? null
    );
  }

  async unidadeBelongsToTenant(unidadeId: string, tenantId: string) {
    return unidadeId.length > 0 && tenantId.length > 0;
  }

  async save(input: SaveOrcamentoInput) {
    const existing = input.id
      ? this.records.find((record) => record.id === input.id && record.tenantId === input.tenantId)
      : undefined;
    const record: OrcamentoRecord = {
      id: input.id ?? crypto.randomUUID(),
      tenantId: input.tenantId,
      unidadeId: input.unidadeId,
      unidadeNome: 'Unidade',
      ano: input.ano,
      descricao: input.descricao ?? null,
      total: 0,
      createdAt: existing?.createdAt ?? new Date(),
      updatedAt: new Date(),
    };
    if (existing) {
      this.records[this.records.indexOf(existing)] = record;
    } else {
      this.records.push(record);
    }
    return record;
  }

  async remove(id: string, tenantId: string) {
    const index = this.records.findIndex((record) => record.id === id && record.tenantId === tenantId);
    if (index >= 0) this.records.splice(index, 1);
  }

  async listLegacyItens(): Promise<OrcamentoItemRecord[]> {
    return [];
  }

  async listCentroValores(): Promise<OrcamentoCentroValorRecord[]> {
    return [];
  }

  async isCentroFolhaDaUnidade() {
    return this.allowCostCenterLeaf;
  }

  async saveCentroValor(input: SaveOrcamentoCentroValorInput) {
    return {
      id: crypto.randomUUID(),
      tenantId: input.tenantId,
      orcamentoId: input.orcamentoId,
      centroLucroId: input.centroLucroId,
      jan: input.jan ?? 0,
      fev: input.fev ?? 0,
      mar: input.mar ?? 0,
      abr: input.abr ?? 0,
      mai: input.mai ?? 0,
      jun: input.jun ?? 0,
      jul: input.jul ?? 0,
      ago: input.ago ?? 0,
      set: input.set ?? 0,
      out: input.out ?? 0,
      nov: input.nov ?? 0,
      dez: input.dez ?? 0,
    };
  }

  async listByAno(ano: number, tenantId: string, unidadeId?: string) {
    return this.records.filter(
      (record) =>
        record.ano === ano &&
        record.tenantId === tenantId &&
        record.unidadeId &&
        (!unidadeId || record.unidadeId === unidadeId),
    );
  }

  async listTotaisPorAno(): Promise<OrcamentoTotalAnual | null> {
    return null;
  }

  async listItensPorAno(): Promise<OrcamentoItemResumo[]> {
    return [];
  }
}

function actor(tenantId: string): SessionUser {
  return {
    id: 'user-1',
    tenantId,
    tenantNome: 'Tenant',
    role: 'TENANT_ADMIN',
    email: 'admin@example.test',
    usuario: 'admin',
    nome: 'Admin',
    perfil: 'Administrador',
    tipoAcesso: 'Operacional',
    unidadeIds: [],
    enabledModules: [],
    permissions: [],
  };
}

describe('OrcamentoService unit/year budgets', () => {
  it('requires a business unit in the budget header', () => {
    expect(
      saveOrcamentoSchema.parse({ ano: 2027, unidadeId: 'unit-1', descricao: 'Plano anual' }),
    ).toEqual({ ano: 2027, unidadeId: 'unit-1', descricao: 'Plano anual' });
  });

  it('allows one budget per tenant, business unit, and year', async () => {
    const service = new OrcamentoService(new InMemoryOrcamentoRepository());

    await service.save(actor('tenant-1'), {
      ano: 2027,
      unidadeId: 'unit-1',
      descricao: 'Plano anual',
    });
    await expect(
      service.save(actor('tenant-1'), { ano: 2027, unidadeId: 'unit-1' }),
    ).rejects.toMatchObject({ statusCode: 409 });

    await expect(
      service.save(actor('tenant-1'), { ano: 2027, unidadeId: 'unit-2' }),
    ).resolves.toMatchObject({ ano: 2027, unidadeId: 'unit-2' });
    await expect(
      service.save(actor('tenant-2'), { ano: 2027, unidadeId: 'unit-1' }),
    ).resolves.toMatchObject({ ano: 2027, unidadeId: 'unit-1' });
  });

  it('only accepts monthly values for linked leaf cost centers', async () => {
    const repository = new InMemoryOrcamentoRepository();
    const service = new OrcamentoService(repository);
    const budget = await service.save(actor('tenant-1'), {
      ano: 2027,
      unidadeId: 'unit-1',
    });
    const monthlyValues = {
      jan: 100,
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
    };

    await expect(
      service.saveCentroValor(actor('tenant-1'), budget.id, 'leaf-1', monthlyValues),
    ).resolves.toMatchObject({ centroLucroId: 'leaf-1', jan: 100 });

    repository.allowCostCenterLeaf = false;
    await expect(
      service.saveCentroValor(actor('tenant-1'), budget.id, 'parent-1', monthlyValues),
    ).rejects.toMatchObject({ statusCode: 400 });
  });
});
