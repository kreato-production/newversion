import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { createAuthenticate, createRequireTenantAccess } from '../../../plugins/auth.js';
import { createRequirePermission } from '../../../plugins/permissions.js';
import type { AuthenticatedRequest } from '../../../fastify.js';
import type { AuthService } from '../../auth/auth.service.js';
import {
  saveOrcamentoCentroValorSchema,
  saveOrcamentoSchema,
  OrcamentoService,
} from '../orcamento.service.js';

const listQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(1000).default(200),
  offset: z.coerce.number().int().min(0).default(0),
});

const anoQuerySchema = z.object({
  ano: z.coerce.number().int().min(2000).max(2100),
  unidadeId: z.string().min(1).optional(),
});

export function createOrcamentoRoutes(
  authService: AuthService,
  orcamentoService: OrcamentoService,
): FastifyPluginAsync {
  return async (app) => {
    const authenticate = createAuthenticate(authService);
    const requireTenantAccess = createRequireTenantAccess();
    const pre = [authenticate, requireTenantAccess];
    const requireIncluir = createRequirePermission(authService, 'Financeiro', 'Orçamento', 'incluir');
    const requireAlterar = createRequirePermission(authService, 'Financeiro', 'Orçamento', 'alterar');
    const requireExcluir = createRequirePermission(authService, 'Financeiro', 'Orçamento', 'excluir');

    // ─── Orçamentos ───────────────────────────────────────────────────────────

    app.get('/orcamento', { preHandler: pre }, async (request, reply) => {
      const { user } = request as AuthenticatedRequest;
      const query = listQuerySchema.parse(request.query);
      return reply.status(200).send(await orcamentoService.list(user, query));
    });

    app.get('/orcamento/legado', { preHandler: pre }, async (request, reply) => {
      const { user } = request as AuthenticatedRequest;
      return reply.status(200).send(await orcamentoService.listLegacy(user));
    });

    app.get('/orcamento/legado/:id/itens', { preHandler: pre }, async (request, reply) => {
      const { user } = request as AuthenticatedRequest;
      const { id } = request.params as { id: string };
      return reply.status(200).send(await orcamentoService.listLegacyItens(user, id));
    });

    app.get('/orcamento/por-ano', { preHandler: pre }, async (request, reply) => {
      const { user } = request as AuthenticatedRequest;
      const { ano, unidadeId } = anoQuerySchema.parse(request.query);
      return reply.status(200).send(await orcamentoService.listByAno(user, ano, unidadeId));
    });

    app.get('/orcamento/totais-por-ano', { preHandler: pre }, async (request, reply) => {
      const { user } = request as AuthenticatedRequest;
      const { ano, unidadeId } = anoQuerySchema.parse(request.query);
      return reply.status(200).send(await orcamentoService.listTotaisPorAno(user, ano, unidadeId));
    });

    app.get('/orcamento/itens-por-ano', { preHandler: pre }, async (request, reply) => {
      const { user } = request as AuthenticatedRequest;
      const { ano } = anoQuerySchema.parse(request.query);
      return reply.status(200).send(await orcamentoService.listItensPorAno(user, ano));
    });

    app.get('/orcamento/:id', { preHandler: pre }, async (request, reply) => {
      const { user } = request as AuthenticatedRequest;
      const { id } = request.params as { id: string };
      const item = await orcamentoService.getOrcamentoComCentros(user, id);
      if (!item) return reply.status(404).send({ message: 'Orçamento não encontrado' });
      return reply.status(200).send(item);
    });

    app.get('/orcamento/:id/centros', { preHandler: pre }, async (request, reply) => {
      const { user } = request as AuthenticatedRequest;
      const { id } = request.params as { id: string };
      return reply.status(200).send(await orcamentoService.listCentroValores(user, id));
    });

    app.put('/orcamento/:id/centros/:centroId', { preHandler: [...pre, requireAlterar] }, async (request, reply) => {
      const { user } = request as AuthenticatedRequest;
      const { id, centroId } = request.params as { id: string; centroId: string };
      const input = saveOrcamentoCentroValorSchema.parse(request.body);
      return reply.status(200).send(
        await orcamentoService.saveCentroValor(user, id, centroId, input),
      );
    });

    app.post('/orcamento', { preHandler: [...pre, requireIncluir] }, async (request, reply) => {
      const { user } = request as AuthenticatedRequest;
      return reply.status(200).send(
        await orcamentoService.save(user, saveOrcamentoSchema.parse(request.body)),
      );
    });

    app.put('/orcamento/:id', { preHandler: [...pre, requireAlterar] }, async (request, reply) => {
      const { user } = request as AuthenticatedRequest;
      const { id } = request.params as { id: string };
      return reply.status(200).send(
        await orcamentoService.save(user, saveOrcamentoSchema.parse({ ...(request.body as object), id })),
      );
    });

    app.delete('/orcamento/:id', { preHandler: [...pre, requireExcluir] }, async (request, reply) => {
      const { user } = request as AuthenticatedRequest;
      const { id } = request.params as { id: string };
      await orcamentoService.remove(user, id);
      return reply.status(204).send();
    });

  };
}
