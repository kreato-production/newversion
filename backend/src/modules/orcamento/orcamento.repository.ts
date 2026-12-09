import { randomUUID } from 'node:crypto';
import { prisma } from '../../lib/prisma.js';

export class OrcamentoUnidadeAnoConflictError extends Error {}

// ─── Types ────────────────────────────────────────────────────────────────────

export type OrcamentoRecord = {
  id: string;
  tenantId: string;
  unidadeId: string | null;
  unidadeNome: string | null;
  ano: number;
  descricao: string | null;
  total: number;
  createdAt: Date | null;
  updatedAt: Date | null;
};

export type OrcamentoItemRecord = {
  id: string;
  tenantId: string;
  orcamentoId: string;
  categoria: string; // 'recursos_tecnicos' | 'equipamentos' | 'despesas'
  itemNome: string;
  recursoId: string | null;
  jan: number; fev: number; mar: number; abr: number;
  mai: number; jun: number; jul: number; ago: number;
  set: number; out: number; nov: number; dez: number;
};

export type SaveOrcamentoInput = {
  id?: string;
  tenantId: string;
  unidadeId: string;
  ano: number;
  descricao?: string | null;
  createdBy?: string | null;
};

export type OrcamentoCentroValorRecord = {
  id: string;
  tenantId: string;
  orcamentoId: string;
  centroLucroId: string;
  jan: number; fev: number; mar: number; abr: number;
  mai: number; jun: number; jul: number; ago: number;
  set: number; out: number; nov: number; dez: number;
};

export type SaveOrcamentoCentroValorInput = {
  tenantId: string;
  orcamentoId: string;
  centroLucroId: string;
  jan?: number; fev?: number; mar?: number; abr?: number;
  mai?: number; jun?: number; jul?: number; ago?: number;
  set?: number; out?: number; nov?: number; dez?: number;
};

type OrcamentoRow = {
  id: string;
  tenant_id: string;
  unidade_id: string | null;
  unidade_nome: string | null;
  ano: number;
  descricao: string | null;
  total: string | null;
  created_at: Date | null;
  updated_at: Date | null;
};

type OrcamentoItemRow = {
  id: string;
  tenant_id: string;
  orcamento_id: string;
  categoria: string;
  item_nome: string;
  recurso_id: string | null;
  jan: string; fev: string; mar: string; abr: string;
  mai: string; jun: string; jul: string; ago: string;
  set: string; out: string; nov: string; dez: string;
};

type OrcamentoCentroValorRow = {
  id: string;
  tenant_id: string;
  orcamento_id: string;
  centro_lucro_id: string;
  jan: string; fev: string; mar: string; abr: string;
  mai: string; jun: string; jul: string; ago: string;
  set: string; out: string; nov: string; dez: string;
};

// ─── Repository interface ─────────────────────────────────────────────────────

export type OrcamentoTotalAnual = {
  jan: number; fev: number; mar: number; abr: number;
  mai: number; jun: number; jul: number; ago: number;
  set: number; out: number; nov: number; dez: number;
  total: number;
};

export type OrcamentoItemResumo = {
  categoria: string;
  itemNome: string;
  jan: number; fev: number; mar: number; abr: number;
  mai: number; jun: number; jul: number; ago: number;
  set: number; out: number; nov: number; dez: number;
};

export interface OrcamentoRepository {
  listByTenant(tenantId: string, opts?: { limit?: number; offset?: number }): Promise<{ data: OrcamentoRecord[]; total: number }>;
  listLegacyByTenant(tenantId: string): Promise<OrcamentoRecord[]>;
  findById(id: string, tenantId: string): Promise<OrcamentoRecord | null>;
  findByUnidadeAno(ano: number, unidadeId: string, tenantId: string): Promise<OrcamentoRecord | null>;
  unidadeBelongsToTenant(unidadeId: string, tenantId: string): Promise<boolean>;
  save(input: SaveOrcamentoInput): Promise<OrcamentoRecord>;
  remove(id: string, tenantId: string): Promise<void>;
  listLegacyItens(orcamentoId: string, tenantId: string): Promise<OrcamentoItemRecord[]>;
  listCentroValores(orcamentoId: string, tenantId: string): Promise<OrcamentoCentroValorRecord[]>;
  isCentroFolhaDaUnidade(centroLucroId: string, unidadeId: string, tenantId: string): Promise<boolean>;
  saveCentroValor(input: SaveOrcamentoCentroValorInput): Promise<OrcamentoCentroValorRecord>;
  listByAno(ano: number, tenantId: string, unidadeId?: string): Promise<OrcamentoRecord[]>;
  listTotaisPorAno(ano: number, tenantId: string, unidadeId?: string): Promise<OrcamentoTotalAnual | null>;
  listItensPorAno(ano: number, tenantId: string): Promise<OrcamentoItemResumo[]>;
}

// ─── Table init ───────────────────────────────────────────────────────────────

async function ensureTables() {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS orcamentos (
      id text PRIMARY KEY,
      tenant_id text NOT NULL REFERENCES "Tenant"(id) ON DELETE CASCADE,
      ano integer NOT NULL,
      unidade_id text NULL,
      centro_lucro_id text NULL,
      descricao text NULL,
      created_by text NULL,
      created_at timestamptz NOT NULL DEFAULT NOW(),
      updated_at timestamptz NOT NULL DEFAULT NOW()
    )
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS orcamento_itens (
      id text PRIMARY KEY,
      tenant_id text NOT NULL REFERENCES "Tenant"(id) ON DELETE CASCADE,
      orcamento_id text NOT NULL REFERENCES orcamentos(id) ON DELETE CASCADE,
      categoria text NOT NULL,
      item_nome text NOT NULL,
      recurso_id text NULL,
      jan numeric(15,2) NOT NULL DEFAULT 0,
      fev numeric(15,2) NOT NULL DEFAULT 0,
      mar numeric(15,2) NOT NULL DEFAULT 0,
      abr numeric(15,2) NOT NULL DEFAULT 0,
      mai numeric(15,2) NOT NULL DEFAULT 0,
      jun numeric(15,2) NOT NULL DEFAULT 0,
      jul numeric(15,2) NOT NULL DEFAULT 0,
      ago numeric(15,2) NOT NULL DEFAULT 0,
      "set" numeric(15,2) NOT NULL DEFAULT 0,
      "out" numeric(15,2) NOT NULL DEFAULT 0,
      nov numeric(15,2) NOT NULL DEFAULT 0,
      dez numeric(15,2) NOT NULL DEFAULT 0,
      created_at timestamptz NOT NULL DEFAULT NOW()
    )
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS orcamento_centros_valores (
      id text PRIMARY KEY,
      tenant_id text NOT NULL REFERENCES "Tenant"(id) ON DELETE CASCADE,
      orcamento_id text NOT NULL REFERENCES orcamentos(id) ON DELETE CASCADE,
      centro_lucro_id text NOT NULL,
      jan numeric(15,2) NOT NULL DEFAULT 0,
      fev numeric(15,2) NOT NULL DEFAULT 0,
      mar numeric(15,2) NOT NULL DEFAULT 0,
      abr numeric(15,2) NOT NULL DEFAULT 0,
      mai numeric(15,2) NOT NULL DEFAULT 0,
      jun numeric(15,2) NOT NULL DEFAULT 0,
      jul numeric(15,2) NOT NULL DEFAULT 0,
      ago numeric(15,2) NOT NULL DEFAULT 0,
      "set" numeric(15,2) NOT NULL DEFAULT 0,
      "out" numeric(15,2) NOT NULL DEFAULT 0,
      nov numeric(15,2) NOT NULL DEFAULT 0,
      dez numeric(15,2) NOT NULL DEFAULT 0,
      created_at timestamptz NOT NULL DEFAULT NOW(),
      updated_at timestamptz NOT NULL DEFAULT NOW()
    )
  `);

  await prisma.$executeRawUnsafe(`
    ALTER TABLE orcamento_itens ADD COLUMN IF NOT EXISTS recurso_id text NULL
  `);
  await prisma.$executeRawUnsafe(`
    ALTER TABLE orcamentos ADD COLUMN IF NOT EXISTS centro_lucro_id text NULL
  `);
  await prisma.$executeRawUnsafe(`
    ALTER TABLE orcamentos ALTER COLUMN centro_lucro_id DROP NOT NULL
  `);
  await prisma.$executeRawUnsafe(`
    ALTER TABLE orcamentos ADD COLUMN IF NOT EXISTS unidade_id text NULL
  `);

  await migrateToUnitBudgets();
}

async function migrateToUnitBudgets() {
  await prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe('LOCK TABLE orcamentos IN ACCESS EXCLUSIVE MODE');
    await tx.$executeRawUnsafe('DROP INDEX IF EXISTS orcamentos_tenant_ano_unique');
    await tx.$executeRawUnsafe(`
      CREATE UNIQUE INDEX IF NOT EXISTS orcamentos_tenant_unidade_ano_unique
      ON orcamentos (tenant_id, unidade_id, ano)
      WHERE unidade_id IS NOT NULL
    `);
    await tx.$executeRawUnsafe(`
      CREATE UNIQUE INDEX IF NOT EXISTS orcamento_centros_valores_unique
      ON orcamento_centros_valores (tenant_id, orcamento_id, centro_lucro_id)
    `);
  });
}

// ─── Row mappers ──────────────────────────────────────────────────────────────

function rowToOrcamento(row: OrcamentoRow): OrcamentoRecord {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    unidadeId: row.unidade_id,
    unidadeNome: row.unidade_nome,
    ano: Number(row.ano),
    descricao: row.descricao,
    total: Number(row.total ?? 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function rowToCentroValor(row: OrcamentoCentroValorRow): OrcamentoCentroValorRecord {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    orcamentoId: row.orcamento_id,
    centroLucroId: row.centro_lucro_id,
    jan: Number(row.jan), fev: Number(row.fev), mar: Number(row.mar), abr: Number(row.abr),
    mai: Number(row.mai), jun: Number(row.jun), jul: Number(row.jul), ago: Number(row.ago),
    set: Number(row.set), out: Number(row.out), nov: Number(row.nov), dez: Number(row.dez),
  };
}

function rowToItem(row: OrcamentoItemRow): OrcamentoItemRecord {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    orcamentoId: row.orcamento_id,
    categoria: row.categoria,
    itemNome: row.item_nome,
    recursoId: row.recurso_id,
    jan: Number(row.jan), fev: Number(row.fev), mar: Number(row.mar), abr: Number(row.abr),
    mai: Number(row.mai), jun: Number(row.jun), jul: Number(row.jul), ago: Number(row.ago),
    set: Number(row.set), out: Number(row.out), nov: Number(row.nov), dez: Number(row.dez),
  };
}

// ─── Implementation ───────────────────────────────────────────────────────────

export class PrismaOrcamentoRepository implements OrcamentoRepository {
  private ready: Promise<void> | null = null;

  private ensureTables() {
    if (!this.ready) {
      this.ready = ensureTables().catch((err) => {
        this.ready = null;
        throw err;
      });
    }
    return this.ready;
  }

  async listByTenant(tenantId: string, opts?: { limit?: number; offset?: number }): Promise<{ data: OrcamentoRecord[]; total: number }> {
    await this.ensureTables();
    const limit = opts?.limit ?? 1000;
    const offset = opts?.offset ?? 0;

    const [countRows, rows] = await Promise.all([
      prisma.$queryRaw<[{ count: bigint }]>`
        SELECT COUNT(*)::bigint as count
        FROM orcamentos
        WHERE tenant_id = ${tenantId} AND unidade_id IS NOT NULL
      `,
      prisma.$queryRaw<OrcamentoRow[]>`
        SELECT o.id, o.tenant_id, o.unidade_id, u.nome AS unidade_nome, o.ano,
               o.descricao, o.created_at, o.updated_at,
               COALESCE((
                 SELECT SUM(v.jan+v.fev+v.mar+v.abr+v.mai+v.jun+
                            v.jul+v.ago+v."set"+v."out"+v.nov+v.dez)
                 FROM orcamento_centros_valores v WHERE v.orcamento_id = o.id
               ), 0) as total
        FROM orcamentos o
        JOIN "UnidadeNegocio" u ON u.id::text = o.unidade_id
        WHERE o.tenant_id = ${tenantId} AND o.unidade_id IS NOT NULL
        ORDER BY o.ano DESC, u.nome ASC, o.id ASC
        LIMIT ${limit} OFFSET ${offset}
      `,
    ]);

    return {
      total: Number(countRows[0]?.count ?? 0),
      data: rows.map(rowToOrcamento),
    };
  }

  async listLegacyByTenant(tenantId: string): Promise<OrcamentoRecord[]> {
    await this.ensureTables();
    const rows = await prisma.$queryRaw<OrcamentoRow[]>`
      SELECT o.id, o.tenant_id, o.unidade_id, NULL::text AS unidade_nome, o.ano,
             o.descricao, o.created_at, o.updated_at,
             COALESCE((
               SELECT SUM(i.jan+i.fev+i.mar+i.abr+i.mai+i.jun+
                          i.jul+i.ago+i."set"+i."out"+i.nov+i.dez)
               FROM orcamento_itens i WHERE i.orcamento_id = o.id
             ), 0) as total
      FROM orcamentos o
      WHERE o.tenant_id = ${tenantId} AND o.unidade_id IS NULL
      ORDER BY o.ano DESC, o.id ASC
    `;
    return rows.map(rowToOrcamento);
  }

  async findById(id: string, tenantId: string): Promise<OrcamentoRecord | null> {
    await this.ensureTables();
    const rows = await prisma.$queryRaw<OrcamentoRow[]>`
      SELECT o.id, o.tenant_id, o.unidade_id, u.nome AS unidade_nome, o.ano,
             o.descricao, o.created_at, o.updated_at,
             CASE WHEN o.unidade_id IS NULL THEN COALESCE((
               SELECT SUM(i.jan+i.fev+i.mar+i.abr+i.mai+i.jun+
                          i.jul+i.ago+i."set"+i."out"+i.nov+i.dez)
               FROM orcamento_itens i WHERE i.orcamento_id = o.id
             ), 0) ELSE COALESCE((
               SELECT SUM(v.jan+v.fev+v.mar+v.abr+v.mai+v.jun+
                          v.jul+v.ago+v."set"+v."out"+v.nov+v.dez)
               FROM orcamento_centros_valores v WHERE v.orcamento_id = o.id
             ), 0) END as total
      FROM orcamentos o
      LEFT JOIN "UnidadeNegocio" u ON u.id::text = o.unidade_id
      WHERE o.id = ${id} AND o.tenant_id = ${tenantId}
    `;
    return rows[0] ? rowToOrcamento(rows[0]) : null;
  }

  async findByUnidadeAno(ano: number, unidadeId: string, tenantId: string): Promise<OrcamentoRecord | null> {
    await this.ensureTables();
    const rows = await prisma.$queryRaw<OrcamentoRow[]>`
      SELECT o.id, o.tenant_id, o.unidade_id, u.nome AS unidade_nome, o.ano,
             o.descricao, o.created_at, o.updated_at,
             COALESCE((
               SELECT SUM(v.jan+v.fev+v.mar+v.abr+v.mai+v.jun+
                          v.jul+v.ago+v."set"+v."out"+v.nov+v.dez)
               FROM orcamento_centros_valores v WHERE v.orcamento_id = o.id
             ), 0) as total
      FROM orcamentos o
      JOIN "UnidadeNegocio" u ON u.id::text = o.unidade_id
      WHERE o.ano = ${ano} AND o.tenant_id = ${tenantId} AND o.unidade_id = ${unidadeId}
      LIMIT 1
    `;
    return rows[0] ? rowToOrcamento(rows[0]) : null;
  }

  async unidadeBelongsToTenant(unidadeId: string, tenantId: string): Promise<boolean> {
    await this.ensureTables();
    const rows = await prisma.$queryRaw<Array<{ exists: boolean }>>`
      SELECT EXISTS (
        SELECT 1 FROM "UnidadeNegocio"
        WHERE id::text = ${unidadeId} AND "tenantId"::text = ${tenantId}
      ) AS exists
    `;
    return rows[0]?.exists ?? false;
  }

  async save(input: SaveOrcamentoInput): Promise<OrcamentoRecord> {
    await this.ensureTables();
    const id = input.id ?? randomUUID();
    const now = new Date();

    if (input.id) {
      await prisma.$executeRawUnsafe(
        `UPDATE orcamentos SET ano=$1, unidade_id=$2, descricao=$3, updated_at=$4 WHERE id=$5 AND tenant_id=$6`,
        input.ano, input.unidadeId, input.descricao ?? null, now, id, input.tenantId,
      );
    } else {
      const inserted = await prisma.$queryRaw<Array<{ id: string }>>`
        INSERT INTO orcamentos (id, tenant_id, unidade_id, ano, descricao, created_by, created_at, updated_at)
        VALUES (${id}, ${input.tenantId}, ${input.unidadeId}, ${input.ano}, ${input.descricao ?? null},
                ${input.createdBy ?? null}, ${now}, ${now})
        ON CONFLICT (tenant_id, unidade_id, ano) WHERE unidade_id IS NOT NULL DO NOTHING
        RETURNING id
      `;
      if (!inserted[0]) throw new OrcamentoUnidadeAnoConflictError();
    }

    const result = input.id
      ? await this.findById(id, input.tenantId)
      : await this.findByUnidadeAno(input.ano, input.unidadeId, input.tenantId);
    if (!result) throw new Error('Orçamento da unidade não encontrado após salvar.');
    return result;
  }

  async remove(id: string, tenantId: string): Promise<void> {
    await this.ensureTables();
    await prisma.$executeRawUnsafe(`DELETE FROM orcamentos WHERE id=$1 AND tenant_id=$2`, id, tenantId);
  }

  async listLegacyItens(orcamentoId: string, tenantId: string): Promise<OrcamentoItemRecord[]> {
    await this.ensureTables();
    const rows = await prisma.$queryRaw<OrcamentoItemRow[]>`
      SELECT id, tenant_id, orcamento_id, categoria, item_nome, recurso_id,
             jan, fev, mar, abr, mai, jun, jul, ago,
             "set" as set, "out" as out, nov, dez
      FROM orcamento_itens
      WHERE orcamento_id = ${orcamentoId} AND tenant_id = ${tenantId}
      ORDER BY categoria, item_nome
    `;
    return rows.map(rowToItem);
  }

  async listCentroValores(orcamentoId: string, tenantId: string): Promise<OrcamentoCentroValorRecord[]> {
    await this.ensureTables();
    const rows = await prisma.$queryRaw<OrcamentoCentroValorRow[]>`
      SELECT id, tenant_id, orcamento_id, centro_lucro_id,
             jan, fev, mar, abr, mai, jun, jul, ago, "set" AS set, "out" AS out, nov, dez
      FROM orcamento_centros_valores
      WHERE orcamento_id = ${orcamentoId} AND tenant_id = ${tenantId}
    `;
    return rows.map(rowToCentroValor);
  }

  async isCentroFolhaDaUnidade(centroLucroId: string, unidadeId: string, tenantId: string): Promise<boolean> {
    await this.ensureTables();
    const rows = await prisma.$queryRaw<Array<{ exists: boolean }>>`
      SELECT EXISTS (
        SELECT 1
        FROM centros_lucro center
        JOIN centro_lucro_unidades link
          ON link.centro_lucro_id = center.id
         AND link.unidade_negocio_id = ${unidadeId}
         AND link.tenant_id = ${tenantId}
        WHERE center.id = ${centroLucroId}
          AND center.tenant_id = ${tenantId}
          AND NOT EXISTS (
            SELECT 1
            FROM centros_lucro child
            JOIN centro_lucro_unidades child_link
              ON child_link.centro_lucro_id = child.id
             AND child_link.unidade_negocio_id = ${unidadeId}
             AND child_link.tenant_id = ${tenantId}
            WHERE child.parent_id = center.id
              AND child.tenant_id = ${tenantId}
          )
      ) AS exists
    `;
    return rows[0]?.exists ?? false;
  }

  async saveCentroValor(input: SaveOrcamentoCentroValorInput): Promise<OrcamentoCentroValorRecord> {
    await this.ensureTables();
    const id = randomUUID();
    const n = (value?: number) => value ?? 0;
    const rows = await prisma.$queryRaw<OrcamentoCentroValorRow[]>`
      INSERT INTO orcamento_centros_valores (
        id, tenant_id, orcamento_id, centro_lucro_id,
        jan, fev, mar, abr, mai, jun, jul, ago, "set", "out", nov, dez
      ) VALUES (
        ${id}, ${input.tenantId}, ${input.orcamentoId}, ${input.centroLucroId},
        ${n(input.jan)}, ${n(input.fev)}, ${n(input.mar)}, ${n(input.abr)},
        ${n(input.mai)}, ${n(input.jun)}, ${n(input.jul)}, ${n(input.ago)},
        ${n(input.set)}, ${n(input.out)}, ${n(input.nov)}, ${n(input.dez)}
      )
      ON CONFLICT (tenant_id, orcamento_id, centro_lucro_id) DO UPDATE SET
        jan = EXCLUDED.jan, fev = EXCLUDED.fev, mar = EXCLUDED.mar, abr = EXCLUDED.abr,
        mai = EXCLUDED.mai, jun = EXCLUDED.jun, jul = EXCLUDED.jul, ago = EXCLUDED.ago,
        "set" = EXCLUDED."set", "out" = EXCLUDED."out", nov = EXCLUDED.nov, dez = EXCLUDED.dez,
        updated_at = NOW()
      RETURNING id, tenant_id, orcamento_id, centro_lucro_id,
                jan, fev, mar, abr, mai, jun, jul, ago, "set" AS set, "out" AS out, nov, dez
    `;
    if (!rows[0]) throw new Error('Não foi possível salvar o orçamento do centro de custo.');
    return rowToCentroValor(rows[0]);
  }

  async listByAno(ano: number, tenantId: string, unidadeId?: string): Promise<OrcamentoRecord[]> {
    await this.ensureTables();
    const rows = await prisma.$queryRaw<OrcamentoRow[]>`
      SELECT o.id, o.tenant_id, o.unidade_id, u.nome AS unidade_nome, o.ano,
             o.descricao, o.created_at, o.updated_at,
             COALESCE((
               SELECT SUM(v.jan+v.fev+v.mar+v.abr+v.mai+v.jun+
                          v.jul+v.ago+v."set"+v."out"+v.nov+v.dez)
               FROM orcamento_centros_valores v WHERE v.orcamento_id = o.id
             ), 0) as total
      FROM orcamentos o
      JOIN "UnidadeNegocio" u ON u.id::text = o.unidade_id
      WHERE o.ano = ${ano} AND o.tenant_id = ${tenantId}
        AND o.unidade_id IS NOT NULL
        AND (${unidadeId ?? null}::text IS NULL OR o.unidade_id = ${unidadeId ?? null})
      ORDER BY u.nome
    `;
    return rows.map(rowToOrcamento);
  }

  async listItensPorAno(ano: number, tenantId: string): Promise<OrcamentoItemResumo[]> {
    await this.ensureTables();
    type Row = {
      categoria: string;
      item_nome: string;
      jan: string; fev: string; mar: string; abr: string;
      mai: string; jun: string; jul: string; ago: string;
      set: string; out: string; nov: string; dez: string;
    };
    const rows = await prisma.$queryRaw<Row[]>`
      SELECT i.categoria,
             i.item_nome,
             COALESCE(SUM(i.jan), 0) as jan, COALESCE(SUM(i.fev), 0) as fev,
             COALESCE(SUM(i.mar), 0) as mar, COALESCE(SUM(i.abr), 0) as abr,
             COALESCE(SUM(i.mai), 0) as mai, COALESCE(SUM(i.jun), 0) as jun,
             COALESCE(SUM(i.jul), 0) as jul, COALESCE(SUM(i.ago), 0) as ago,
             COALESCE(SUM(i."set"), 0) as set, COALESCE(SUM(i."out"), 0) as out,
             COALESCE(SUM(i.nov), 0) as nov, COALESCE(SUM(i.dez), 0) as dez
      FROM orcamentos o
      JOIN orcamento_itens i ON i.orcamento_id = o.id AND i.tenant_id = o.tenant_id
      WHERE o.ano = ${ano} AND o.tenant_id = ${tenantId} AND o.unidade_id IS NULL
      GROUP BY i.categoria, i.item_nome
      ORDER BY i.categoria, i.item_nome
    `;
    return rows.map((r) => ({
      categoria: r.categoria,
      itemNome: r.item_nome,
      jan: Number(r.jan), fev: Number(r.fev), mar: Number(r.mar), abr: Number(r.abr),
      mai: Number(r.mai), jun: Number(r.jun), jul: Number(r.jul), ago: Number(r.ago),
      set: Number(r.set), out: Number(r.out), nov: Number(r.nov), dez: Number(r.dez),
    }));
  }

  async listTotaisPorAno(
    ano: number,
    tenantId: string,
    unidadeId?: string,
  ): Promise<OrcamentoTotalAnual | null> {
    await this.ensureTables();
    type TotalRow = {
      budget_count: number;
      jan: string; fev: string; mar: string; abr: string;
      mai: string; jun: string; jul: string; ago: string;
      set: string; out: string; nov: string; dez: string;
      total: string;
    };
    const rows = await prisma.$queryRaw<TotalRow[]>`
      SELECT COUNT(DISTINCT o.id)::int AS budget_count,
             COALESCE(SUM(v.jan), 0) as jan, COALESCE(SUM(v.fev), 0) as fev,
             COALESCE(SUM(v.mar), 0) as mar, COALESCE(SUM(v.abr), 0) as abr,
             COALESCE(SUM(v.mai), 0) as mai, COALESCE(SUM(v.jun), 0) as jun,
             COALESCE(SUM(v.jul), 0) as jul, COALESCE(SUM(v.ago), 0) as ago,
             COALESCE(SUM(v."set"), 0) as set, COALESCE(SUM(v."out"), 0) as out,
             COALESCE(SUM(v.nov), 0) as nov, COALESCE(SUM(v.dez), 0) as dez,
             COALESCE(SUM(
               v.jan+v.fev+v.mar+v.abr+v.mai+v.jun+
               v.jul+v.ago+v."set"+v."out"+v.nov+v.dez
             ), 0) as total
      FROM orcamentos o
      LEFT JOIN orcamento_centros_valores v
        ON v.orcamento_id = o.id AND v.tenant_id = o.tenant_id
      WHERE o.ano = ${ano} AND o.tenant_id = ${tenantId} AND o.unidade_id IS NOT NULL
        AND (${unidadeId ?? null}::text IS NULL OR o.unidade_id = ${unidadeId ?? null})
    `;
    const row = rows[0];
    if (!row || row.budget_count === 0) return null;
    return {
      jan: Number(row.jan), fev: Number(row.fev), mar: Number(row.mar), abr: Number(row.abr),
      mai: Number(row.mai), jun: Number(row.jun), jul: Number(row.jul), ago: Number(row.ago),
      set: Number(row.set), out: Number(row.out), nov: Number(row.nov), dez: Number(row.dez),
      total: Number(row.total),
    };
  }
}
