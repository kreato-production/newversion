import { z } from 'zod';
import type { SessionUser } from '../auth/auth.types.js';
import { ensureSameTenant, resolveTenantId } from '../common/access.js';
import { BadRequestError } from '../common/errors.js';
import type { ConteudoRecord, ConteudosRepository } from './conteudos.repository.js';

const conteudoEtapaAlocacaoSchema = z.object({
  recursoId: z.string().min(1),
  quantidade: z.number().int().min(1),
  de: z.string(),
  ate: z.string(),
});

const conteudoEtapaAtividadeSchema = z.object({
  id: z.string().min(1),
  nome: z.string(),
  horaInicio: z.string(),
  horaFim: z.string(),
  duracaoMinutos: z.number().int().min(0),
  recursosTecnicos: z.array(conteudoEtapaAlocacaoSchema),
  equipamentos: z.array(conteudoEtapaAlocacaoSchema),
  espacos: z.array(conteudoEtapaAlocacaoSchema),
});

const conteudoEtapaSchema = z.object({
  id: z.string().min(1),
  nome: z.string(),
  cor: z.string(),
  atividades: z.array(conteudoEtapaAtividadeSchema),
});

export const saveConteudoSchema = z.object({
  id: z.string().optional(),
  tenantId: z.string().uuid().optional(),
  codigoExterno: z.string().optional().nullable(),
  descricao: z.string().min(1),
  quantidadeEpisodios: z.number().int().optional().nullable(),
  centroLucroId: z.string().optional().nullable(),
  unidadeNegocioId: z.string().uuid().optional().nullable(),
  programaId: z.string().uuid().optional().nullable(),
  tipoConteudoId: z.string().optional().nullable(),
  classificacaoId: z.string().optional().nullable(),
  anoProducao: z.string().optional().nullable(),
  sinopse: z.string().optional().nullable(),
  orcamento: z.number().optional().nullable(),
  tabelaPrecoId: z.string().optional().nullable(),
  frequenciaDataInicio: z.string().optional().nullable(),
  frequenciaDataFim: z.string().optional().nullable(),
  frequenciaDiasSemana: z.array(z.number().int()).optional().nullable(),
  etapas: z.array(conteudoEtapaSchema).optional(),
});

export const conteudoResourceTypeSchema = z.enum(['tecnico', 'fisico']);

export const saveConteudoResourceSchema = z.object({
  tabelaPrecoId: z.string().optional().nullable(),
  recursoId: z.string().min(1),
  valorHora: z.number().nonnegative().default(0),
  quantidade: z.number().int().min(1).default(1),
  quantidadeHoras: z.number().nonnegative().default(0),
  valorTotal: z.number().nonnegative().default(0),
  descontoPercentual: z.number().min(0).max(100).default(0),
  valorComDesconto: z.number().nonnegative().default(0),
});

export const updateConteudoResourceSchema = z.object({
  quantidade: z.number().int().min(1),
  quantidadeHoras: z.number().nonnegative(),
  valorTotal: z.number().nonnegative(),
  descontoPercentual: z.number().min(0).max(100),
  valorComDesconto: z.number().nonnegative(),
});

export const saveConteudoTerceiroSchema = z.object({
  servicoId: z.string().min(1),
  valorPrevisto: z.number().nonnegative().default(0),
});

export const updateConteudoTerceiroSchema = z.object({
  valorPrevisto: z.number().nonnegative(),
});

export const saveConteudoEspacoSchema = z.object({
  espacoId: z.string().min(1),
  descricao: z.string().optional().nullable(),
  horaInicio: z.string().optional().nullable(),
  horaFim: z.string().optional().nullable(),
  data: z.string().optional().nullable(),
});

export const updateConteudoEspacoSchema = z.object({
  espacoId: z.string().min(1),
  descricao: z.string().optional().nullable(),
  horaInicio: z.string().optional().nullable(),
  horaFim: z.string().optional().nullable(),
  data: z.string().optional().nullable(),
});

export const conteudoEspacoResourceTypeSchema = z.enum(['fisico', 'tecnico']);

export const saveConteudoEspacoResourceSchema = z.object({
  recursoId: z.string().min(1),
  valorHora: z.number().nonnegative().default(0),
  quantidade: z.number().int().min(1).default(1),
  horaInicio: z.string().optional().nullable(),
  horaFim: z.string().optional().nullable(),
  data: z.string().optional().nullable(),
  valorTotal: z.number().nonnegative().default(0),
  descontoPercentual: z.number().min(0).max(100).default(0),
  valorComDesconto: z.number().nonnegative().default(0),
});

export const updateConteudoEspacoResourceSchema = z.object({
  quantidade: z.number().int().min(1),
  horaInicio: z.string().optional().nullable(),
  horaFim: z.string().optional().nullable(),
  data: z.string().optional().nullable(),
  valorTotal: z.number().nonnegative(),
  descontoPercentual: z.number().min(0).max(100),
  valorComDesconto: z.number().nonnegative(),
});

export type SaveConteudoDto = z.infer<typeof saveConteudoSchema>;

function formatDate(date: Date | null): string {
  return date ? date.toISOString() : '';
}

function toConteudoDto(item: ConteudoRecord) {
  return {
    id: item.id,
    codigoExterno: item.codigoExterno || '',
    descricao: item.descricao,
    quantidadeEpisodios: item.quantidadeEpisodios || 0,
    centroLucroId: item.centroLucroId || '',
    centroLucro: item.centroLucroNome || '',
    unidadeNegocioId: item.unidadeNegocioId || '',
    unidadeNegocio: item.unidadeNegocioNome || '',
    programaId: item.programaId || '',
    programaNome: item.programaNome || '',
    tipoConteudoId: item.tipoConteudoId || '',
    tipoConteudo: item.tipoConteudoNome || '',
    classificacaoId: item.classificacaoId || '',
    classificacao: item.classificacaoNome || '',
    anoProducao: item.anoProducao || '',
    sinopse: item.sinopse || '',
    usuarioCadastro: item.createdBy || '',
    dataCadastro: formatDate(item.createdAt),
    tabelaPrecoId: item.tabelaPrecoId || '',
    tabelaPrecoNome: item.tabelaPrecoNome || '',
    frequenciaDataInicio: item.frequenciaDataInicio || '',
    frequenciaDataFim: item.frequenciaDataFim || '',
    frequenciaDiasSemana: item.frequenciaDiasSemana || [],
    etapas: item.etapas,
    orcamento: item.orcamento,
  };
}

export class ConteudosService {
  constructor(private readonly repository: ConteudosRepository) {}

  async list(actor: SessionUser, opts?: { limit?: number; offset?: number }) {
    const tenantId = resolveTenantId(actor, actor.tenantId);
    const { data, total } = await this.repository.listByTenant(tenantId, {
      ...opts,
      unidadeIds: actor.unidadeIds,
    });

    return {
      total,
      data: data.map(toConteudoDto),
    };
  }

  async getById(actor: SessionUser, id: string) {
    const existing = await this.repository.findById(id);
    if (!existing) {
      return null;
    }

    ensureSameTenant(actor, existing.tenantId);
    // Same unit restriction as the list: a conteudo of another unidade is not found.
    const unidadeIds = actor.unidadeIds ?? [];
    if (
      unidadeIds.length > 0 &&
      (!existing.unidadeNegocioId || !unidadeIds.includes(existing.unidadeNegocioId))
    ) {
      return null;
    }
    return toConteudoDto(existing);
  }

  async save(actor: SessionUser, input: SaveConteudoDto) {
    const tenantId = resolveTenantId(actor, input.tenantId ?? actor.tenantId);

    if (input.id) {
      const existing = await this.repository.findById(input.id);
      if (existing) {
        ensureSameTenant(actor, existing.tenantId);
      }
    }

    const item = await this.repository.save({
      id: input.id,
      tenantId,
      codigoExterno: input.codigoExterno,
      descricao: input.descricao,
      quantidadeEpisodios: input.quantidadeEpisodios,
      centroLucroId: input.centroLucroId,
      unidadeNegocioId: input.unidadeNegocioId,
      programaId: input.programaId,
      tipoConteudoId: input.tipoConteudoId,
      classificacaoId: input.classificacaoId,
      anoProducao: input.anoProducao,
      sinopse: input.sinopse,
      orcamento: input.orcamento,
      tabelaPrecoId: input.tabelaPrecoId,
      frequenciaDataInicio: input.frequenciaDataInicio,
      frequenciaDataFim: input.frequenciaDataFim,
      frequenciaDiasSemana: input.frequenciaDiasSemana,
      etapas: input.etapas,
      createdBy: actor.id,
    });

    return toConteudoDto(item);
  }

  async remove(actor: SessionUser, id: string) {
    const existing = await this.repository.findById(id);
    if (!existing) {
      throw new Error('Conteudo nao encontrado');
    }

    ensureSameTenant(actor, existing.tenantId);

    if (await this.repository.hasLinkedGravacoes(id)) {
      throw new Error('Conteudo possui gravacoes vinculadas e nao pode ser excluido');
    }

    await this.repository.remove(id);
  }

  async listOptions(actor: SessionUser) {
    const tenantId = resolveTenantId(actor, actor.tenantId);
    return this.repository.listOptions(tenantId, actor.unidadeIds);
  }

  async listResources(
    actor: SessionUser,
    conteudoId: string,
    tipo: z.infer<typeof conteudoResourceTypeSchema>,
    tabelaPrecoId?: string | null,
  ) {
    const existing = await this.repository.findById(conteudoId);
    if (!existing) {
      throw new Error('Conteudo nao encontrado');
    }

    ensureSameTenant(actor, existing.tenantId);
    return this.repository.listResources(
      existing.tenantId ?? resolveTenantId(actor, actor.tenantId),
      conteudoId,
      tipo,
      tabelaPrecoId,
    );
  }

  async addResource(
    actor: SessionUser,
    conteudoId: string,
    tipo: z.infer<typeof conteudoResourceTypeSchema>,
    input: z.infer<typeof saveConteudoResourceSchema>,
  ) {
    const existing = await this.repository.findById(conteudoId);
    if (!existing) {
      throw new Error('Conteudo nao encontrado');
    }

    ensureSameTenant(actor, existing.tenantId);
    return this.repository.addResource({
      tenantId: existing.tenantId ?? resolveTenantId(actor, actor.tenantId),
      conteudoId,
      tabelaPrecoId: input.tabelaPrecoId,
      tipo,
      recursoId: input.recursoId,
      valorHora: input.valorHora,
      quantidade: input.quantidade,
      quantidadeHoras: input.quantidadeHoras,
      valorTotal: input.valorTotal,
      descontoPercentual: input.descontoPercentual,
      valorComDesconto: input.valorComDesconto,
    });
  }

  async updateResource(
    actor: SessionUser,
    itemId: string,
    tipo: z.infer<typeof conteudoResourceTypeSchema>,
    input: z.infer<typeof updateConteudoResourceSchema>,
  ) {
    const existing = await this.repository.findResourceById(itemId, tipo);
    if (!existing) {
      throw new Error('Recurso do conteudo nao encontrado');
    }

    ensureSameTenant(actor, existing.tenantId);
    return this.repository.updateResource(
      {
        id: itemId,
        quantidade: input.quantidade,
        quantidadeHoras: input.quantidadeHoras,
        valorTotal: input.valorTotal,
        descontoPercentual: input.descontoPercentual,
        valorComDesconto: input.valorComDesconto,
      },
      tipo,
    );
  }

  async removeResource(
    actor: SessionUser,
    itemId: string,
    tipo: z.infer<typeof conteudoResourceTypeSchema>,
  ) {
    const existing = await this.repository.findResourceById(itemId, tipo);
    if (!existing) {
      throw new Error('Recurso do conteudo nao encontrado');
    }

    ensureSameTenant(actor, existing.tenantId);
    await this.repository.removeResource(itemId, tipo);
  }

  async listTerceiros(actor: SessionUser, conteudoId: string) {
    const existing = await this.repository.findById(conteudoId);
    if (!existing) {
      throw new Error('Conteudo nao encontrado');
    }

    ensureSameTenant(actor, existing.tenantId);
    return this.repository.listTerceiros(
      existing.tenantId ?? resolveTenantId(actor, actor.tenantId),
      conteudoId,
    );
  }

  async addTerceiro(
    actor: SessionUser,
    conteudoId: string,
    input: z.infer<typeof saveConteudoTerceiroSchema>,
  ) {
    const existing = await this.repository.findById(conteudoId);
    if (!existing) {
      throw new Error('Conteudo nao encontrado');
    }

    ensureSameTenant(actor, existing.tenantId);
    return this.repository.addTerceiro({
      tenantId: existing.tenantId ?? resolveTenantId(actor, actor.tenantId),
      conteudoId,
      servicoId: input.servicoId,
      valorPrevisto: input.valorPrevisto,
      createdBy: actor.id,
    });
  }

  async updateTerceiro(
    actor: SessionUser,
    itemId: string,
    input: z.infer<typeof updateConteudoTerceiroSchema>,
  ) {
    const existing = await this.repository.findTerceiroById(itemId);
    if (!existing) {
      throw new Error('Terceiro do conteudo nao encontrado');
    }

    ensureSameTenant(actor, existing.tenantId);
    return this.repository.updateTerceiro({
      id: itemId,
      valorPrevisto: input.valorPrevisto,
    });
  }

  async removeTerceiro(actor: SessionUser, itemId: string) {
    const existing = await this.repository.findTerceiroById(itemId);
    if (!existing) {
      throw new Error('Terceiro do conteudo nao encontrado');
    }

    ensureSameTenant(actor, existing.tenantId);
    await this.repository.removeTerceiro(itemId);
  }

  async listEspacos(actor: SessionUser, conteudoId: string) {
    const existing = await this.repository.findById(conteudoId);
    if (!existing) throw new Error('Conteudo nao encontrado');
    ensureSameTenant(actor, existing.tenantId);
    return this.repository.listEspacos(
      existing.tenantId ?? resolveTenantId(actor, actor.tenantId),
      conteudoId,
    );
  }

  async listAvailableEspacos(actor: SessionUser) {
    return this.repository.listAvailableEspacos(resolveTenantId(actor, actor.tenantId));
  }

  private async validateEspacoAvailability(
    espacoId: string,
    horaInicio: string | null | undefined,
    horaFim: string | null | undefined,
  ): Promise<void> {
    if (!horaInicio || !horaFim) return;
    const faixas = await this.repository.findEspacoAvailability(espacoId);
    if (faixas.length === 0) return;
    const isWithin = faixas.some((f) => f.horaInicio <= horaInicio && f.horaFim >= horaFim);
    if (!isWithin) {
      throw new BadRequestError(
        `Horário ${horaInicio}–${horaFim} está fora da disponibilidade cadastrada para este espaço.`,
      );
    }
  }

  async addEspaco(
    actor: SessionUser,
    conteudoId: string,
    input: z.infer<typeof saveConteudoEspacoSchema>,
  ) {
    const existing = await this.repository.findById(conteudoId);
    if (!existing) throw new Error('Conteudo nao encontrado');
    ensureSameTenant(actor, existing.tenantId);
    await this.validateEspacoAvailability(input.espacoId, input.horaInicio, input.horaFim);
    return this.repository.addEspaco({
      tenantId: existing.tenantId ?? resolveTenantId(actor, actor.tenantId),
      conteudoId,
      espacoId: input.espacoId,
      descricao: input.descricao ?? null,
      horaInicio: input.horaInicio ?? null,
      horaFim: input.horaFim ?? null,
      data: input.data ?? null,
      createdBy: actor.id,
    });
  }

  async updateEspaco(
    actor: SessionUser,
    itemId: string,
    input: z.infer<typeof updateConteudoEspacoSchema>,
  ) {
    const existing = await this.repository.findEspacoById(itemId);
    if (!existing) throw new Error('Espaco do conteudo nao encontrado');
    ensureSameTenant(actor, existing.tenantId);
    await this.validateEspacoAvailability(input.espacoId, input.horaInicio, input.horaFim);
    return this.repository.updateEspaco({
      id: itemId,
      espacoId: input.espacoId,
      descricao: input.descricao ?? null,
      horaInicio: input.horaInicio ?? null,
      horaFim: input.horaFim ?? null,
      data: input.data ?? null,
    });
  }

  async removeEspaco(actor: SessionUser, itemId: string) {
    const existing = await this.repository.findEspacoById(itemId);
    if (!existing) throw new Error('Espaco do conteudo nao encontrado');
    ensureSameTenant(actor, existing.tenantId);
    await this.repository.removeEspaco(itemId);
  }

  async listEspacoResources(
    actor: SessionUser,
    conteudoEspacoId: string,
    tipo: z.infer<typeof conteudoEspacoResourceTypeSchema>,
  ) {
    const espaco = await this.repository.findEspacoById(conteudoEspacoId);
    if (!espaco) throw new Error('Espaco do conteudo nao encontrado');
    ensureSameTenant(actor, espaco.tenantId);
    return this.repository.listEspacoResources(espaco.tenantId, conteudoEspacoId, tipo);
  }

  async addEspacoResource(
    actor: SessionUser,
    conteudoEspacoId: string,
    tipo: z.infer<typeof conteudoEspacoResourceTypeSchema>,
    input: z.infer<typeof saveConteudoEspacoResourceSchema>,
  ) {
    const espaco = await this.repository.findEspacoById(conteudoEspacoId);
    if (!espaco) throw new Error('Espaco do conteudo nao encontrado');
    ensureSameTenant(actor, espaco.tenantId);
    return this.repository.addEspacoResource({
      tenantId: espaco.tenantId,
      conteudoEspacoId,
      tipo,
      recursoId: input.recursoId,
      valorHora: input.valorHora,
      quantidade: input.quantidade,
      horaInicio: input.horaInicio ?? null,
      horaFim: input.horaFim ?? null,
      data: input.data ?? null,
      valorTotal: input.valorTotal,
      descontoPercentual: input.descontoPercentual,
      valorComDesconto: input.valorComDesconto,
    });
  }

  async updateEspacoResource(
    actor: SessionUser,
    recursoItemId: string,
    tipo: z.infer<typeof conteudoEspacoResourceTypeSchema>,
    input: z.infer<typeof updateConteudoEspacoResourceSchema>,
  ) {
    const existing = await this.repository.findEspacoResourceById(recursoItemId, tipo);
    if (!existing) throw new Error('Recurso do espaco nao encontrado');
    ensureSameTenant(actor, existing.tenantId);
    return this.repository.updateEspacoResource(
      {
        id: recursoItemId,
        quantidade: input.quantidade,
        horaInicio: input.horaInicio ?? null,
        horaFim: input.horaFim ?? null,
        data: input.data ?? null,
        valorTotal: input.valorTotal,
        descontoPercentual: input.descontoPercentual,
        valorComDesconto: input.valorComDesconto,
      },
      tipo,
    );
  }

  async removeEspacoResource(
    actor: SessionUser,
    recursoItemId: string,
    tipo: z.infer<typeof conteudoEspacoResourceTypeSchema>,
  ) {
    const existing = await this.repository.findEspacoResourceById(recursoItemId, tipo);
    if (!existing) throw new Error('Recurso do espaco nao encontrado');
    ensureSameTenant(actor, existing.tenantId);
    await this.repository.removeEspacoResource(recursoItemId, tipo);
  }

  async generateGravacoes(actor: SessionUser, conteudoId: string) {
    const existing = await this.repository.findById(conteudoId);
    if (!existing) {
      throw new Error('Conteudo nao encontrado');
    }

    ensureSameTenant(actor, existing.tenantId);

    const items = await this.repository.generateGravacoes({
      tenantId: existing.tenantId ?? resolveTenantId(actor, actor.tenantId),
      conteudoId,
      createdById: actor.id,
    });

    return {
      items: items.map((item) => ({
        id: item.id,
        codigo: item.codigo,
        codigoExterno: item.codigoExterno || '',
        nome: item.nome,
        status: item.status || '',
        dataPrevista: formatDate(item.dataPrevista).slice(0, 10),
        dataCadastro: item.createdAt.toISOString(),
      })),
    };
  }
}
