'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Loader2, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency } from '@/lib/currencies';
import {
  ApiOrcamentoRepository,
  type Orcamento,
  type OrcamentoCentroValor,
} from '@/modules/financeiro/orcamento.api';
import {
  ApiParametrizacoesRepository,
  type CentroLucroApiItem,
} from '@/modules/parametrizacoes/parametrizacoes.api.repository';
import { ApiUnidadesRepository } from '@/modules/unidades/unidades.api.repository';

const MONTHS = [
  { key: 'jan', label: 'Jan' },
  { key: 'fev', label: 'Fev' },
  { key: 'mar', label: 'Mar' },
  { key: 'abr', label: 'Abr' },
  { key: 'mai', label: 'Mai' },
  { key: 'jun', label: 'Jun' },
  { key: 'jul', label: 'Jul' },
  { key: 'ago', label: 'Ago' },
  { key: 'set', label: 'Set' },
  { key: 'out', label: 'Out' },
  { key: 'nov', label: 'Nov' },
  { key: 'dez', label: 'Dez' },
] as const;

type MonthKey = (typeof MONTHS)[number]['key'];
type MonthValues = Record<MonthKey, number>;

type CostCenterNode = {
  id: string;
  nome: string;
  parentId: string | null;
  directlyLinked: boolean;
  children: CostCenterNode[];
};

type BudgetTreeRow = {
  id: string;
  parentId: string | null;
  nome: string;
  depth: number;
  hasChildren: boolean;
  editable: boolean;
  monthly: MonthValues;
};

const repo = new ApiOrcamentoRepository();
const centrosRepo = new ApiParametrizacoesRepository();
const unidadesRepo = new ApiUnidadesRepository();

function emptyValues(): MonthValues {
  return Object.fromEntries(MONTHS.map(({ key }) => [key, 0])) as MonthValues;
}

function parseDecimal(value: string): number | null {
  const trimmed = value.trim().replace(/\s/g, '');
  if (!trimmed) return 0;
  const normalized = trimmed.includes(',') ? trimmed.replace(/\./g, '').replace(',', '.') : trimmed;
  if (!/^\d*\.?\d*$/.test(normalized) || normalized === '.' || normalized === '') return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

function buildCenterTree(centros: CentroLucroApiItem[], unidadeId: string): CostCenterNode[] {
  const byId = new Map(centros.map((centro) => [centro.id, centro]));
  const included = new Set(
    centros.filter((centro) => centro.unidadeIds?.includes(unidadeId)).map((centro) => centro.id),
  );

  for (const id of [...included]) {
    let parentId = byId.get(id)?.parentId ?? null;
    const visited = new Set([id]);
    while (parentId && byId.has(parentId) && !visited.has(parentId)) {
      visited.add(parentId);
      included.add(parentId);
      parentId = byId.get(parentId)?.parentId ?? null;
    }
  }

  const nodes = new Map<string, CostCenterNode>();
  for (const centro of centros) {
    if (!included.has(centro.id)) continue;
    nodes.set(centro.id, {
      id: centro.id,
      nome: centro.nome,
      parentId: centro.parentId,
      directlyLinked: centro.unidadeIds?.includes(unidadeId) ?? false,
      children: [],
    });
  }

  const roots: CostCenterNode[] = [];
  for (const node of nodes.values()) {
    const parent = node.parentId ? nodes.get(node.parentId) : undefined;
    if (parent && parent.id !== node.id) parent.children.push(node);
    else roots.push(node);
  }
  if (roots.length === 0 && nodes.size > 0)
    roots.push(nodes.values().next().value as CostCenterNode);

  const visited = new Set<string>();
  const cloneTree = (node: CostCenterNode): CostCenterNode | null => {
    if (visited.has(node.id)) return null;
    visited.add(node.id);
    const children = node.children
      .map(cloneTree)
      .filter((child): child is CostCenterNode => child !== null);
    return { ...node, children };
  };
  const tree = roots.map(cloneTree).filter((node): node is CostCenterNode => node !== null);
  for (const node of nodes.values()) {
    const unvisited = cloneTree(node);
    if (unvisited) tree.push(unvisited);
  }
  return tree;
}

function buildRows(
  nodes: CostCenterNode[],
  valuesByCenter: Map<string, OrcamentoCentroValor>,
  depth = 0,
  parentId: string | null = null,
): BudgetTreeRow[] {
  const rows: BudgetTreeRow[] = [];
  for (const node of nodes) {
    const childRows = node.children.map((child) =>
      buildRows([child], valuesByCenter, depth + 1, node.id),
    );
    const monthly = emptyValues();
    const editable = node.children.length === 0 && node.directlyLinked;
    if (editable) {
      const saved = valuesByCenter.get(node.id);
      if (saved) {
        for (const { key } of MONTHS) monthly[key] = saved[key];
      }
    } else {
      for (const child of childRows) {
        for (const { key } of MONTHS) monthly[key] += child[0]?.monthly[key] ?? 0;
      }
    }
    rows.push(
      {
        id: node.id,
        parentId,
        nome: node.nome,
        depth,
        hasChildren: node.children.length > 0,
        editable,
        monthly,
      },
      ...childRows.flat(),
    );
  }
  return rows;
}

function formatAmount(value: number) {
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function CenterBudgetRow({
  row,
  moeda,
  readOnly,
  expanded,
  hidden,
  onToggle,
  onSave,
}: {
  row: BudgetTreeRow;
  moeda: string;
  readOnly: boolean;
  expanded: boolean;
  hidden: boolean;
  onToggle: (id: string) => void;
  onSave: (id: string, values: MonthValues) => Promise<void>;
}) {
  const [values, setValues] = useState<Record<MonthKey, string>>(
    () =>
      Object.fromEntries(MONTHS.map(({ key }) => [key, String(row.monthly[key])])) as Record<
        MonthKey,
        string
      >,
  );
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  const handleSave = async () => {
    const parsed = {} as MonthValues;
    for (const { key } of MONTHS) {
      const value = parseDecimal(values[key]);
      if (value === null) {
        toast({ title: 'Informe valores decimais válidos.', variant: 'destructive' });
        return;
      }
      parsed[key] = value;
    }
    setIsSaving(true);
    try {
      await onSave(row.id, parsed);
      toast({ title: `Previsão de ${row.nome} salva.` });
    } catch (error) {
      console.error('Error saving cost center budget:', error);
      toast({
        title: 'Erro ao salvar a previsão do centro de custo.',
        description: error instanceof Error ? error.message : String(error),
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <tr hidden={hidden} className="border-b hover:bg-muted/10">
      <td className="min-w-52 px-3 py-1.5 text-sm">
        <div className="flex items-center" style={{ paddingLeft: `${row.depth * 20}px` }}>
          {row.hasChildren ? (
            <button
              type="button"
              className="mr-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded hover:bg-muted"
              aria-label={`${expanded ? 'Recolher' : 'Expandir'} ${row.nome}`}
              aria-expanded={expanded}
              onClick={() => onToggle(row.id)}
            >
              {expanded ? (
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              ) : (
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              )}
            </button>
          ) : (
            <span className="mr-1 h-6 w-6 shrink-0" aria-hidden="true" />
          )}
          {row.nome}
        </div>
      </td>
      {MONTHS.map(({ key }) => {
        if (!row.editable) {
          return (
            <td key={key} className="px-1 py-1 text-right">
              <span className="px-2 text-xs tabular-nums text-muted-foreground">
                {formatAmount(row.monthly[key])}
              </span>
            </td>
          );
        }

        const parsedValue = parseDecimal(values[key]);
        const isDirty = parsedValue === null || parsedValue !== row.monthly[key];
        return (
          <td key={key} className="px-1 py-1 text-right">
            <Input
              type="text"
              inputMode="decimal"
              aria-label={`${row.nome} ${key}`}
              aria-description={isDirty ? 'Alterado, ainda não salvo' : undefined}
              className={`h-7 w-20 text-right text-xs tabular-nums ${
                isDirty
                  ? 'border-amber-500 bg-amber-100 dark:border-amber-700 dark:bg-amber-950/40'
                  : ''
              }`}
              value={values[key]}
              disabled={readOnly}
              onChange={(event) =>
                setValues((current) => ({ ...current, [key]: event.target.value }))
              }
            />
          </td>
        );
      })}
      <td className="border-l bg-muted/20 px-3 py-1.5 text-right text-xs font-semibold tabular-nums">
        {formatCurrency(
          MONTHS.reduce((sum, { key }) => sum + row.monthly[key], 0),
          moeda,
        )}
      </td>
      <td className="w-12 px-1">
        {row.editable && !readOnly && (
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7"
            aria-label={`Salvar centro ${row.nome}`}
            onClick={() => void handleSave()}
            disabled={isSaving}
          >
            {isSaving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
          </Button>
        )}
      </td>
    </tr>
  );
}

export function OrcamentoCentrosPanel({
  orcamento,
  readOnly = false,
}: {
  orcamento: Orcamento;
  readOnly?: boolean;
}) {
  const { toast } = useToast();
  const [centros, setCentros] = useState<CentroLucroApiItem[]>([]);
  const [valores, setValores] = useState<OrcamentoCentroValor[]>([]);
  const [collapsedCenters, setCollapsedCenters] = useState<Set<string>>(() => new Set());
  const [moeda, setMoeda] = useState('BRL');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!orcamento.unidadeId) {
      setLoading(false);
      return;
    }
    void Promise.all([
      centrosRepo.listCentrosLucro(),
      repo.listCentroValores(orcamento.id),
      unidadesRepo.list(),
    ])
      .then(([centerResponse, savedValues, unidades]) => {
        if (!active) return;
        setCentros(centerResponse.data);
        setValores(savedValues);
        const unit = unidades.find((item) => item.id === orcamento.unidadeId);
        if (unit?.moeda) setMoeda(unit.moeda);
      })
      .catch((error: unknown) => {
        if (!active) return;
        console.error('Error loading budget cost centers:', error);
        setLoadError(error instanceof Error ? error.message : String(error));
        toast({
          title: 'Erro ao carregar centros de custo do orçamento.',
          description: error instanceof Error ? error.message : String(error),
          variant: 'destructive',
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [orcamento.id, orcamento.unidadeId, toast]);

  const treeRows = useMemo(() => {
    if (!orcamento.unidadeId) return [];
    const tree = buildCenterTree(centros, orcamento.unidadeId);
    return buildRows(tree, new Map(valores.map((value) => [value.centroLucroId, value])));
  }, [centros, orcamento.unidadeId, valores]);

  const visibleTreeRowIds = useMemo(() => {
    const visible = new Set<string>();
    const hiddenIds = new Set<string>();
    for (const row of treeRows) {
      if (row.parentId && hiddenIds.has(row.parentId)) {
        hiddenIds.add(row.id);
        continue;
      }
      visible.add(row.id);
      if (collapsedCenters.has(row.id)) hiddenIds.add(row.id);
    }
    return visible;
  }, [treeRows, collapsedCenters]);

  const totalMensal = useMemo(() => {
    const totals = emptyValues();
    for (const row of treeRows) {
      if (!row.editable) continue;
      for (const { key } of MONTHS) totals[key] += row.monthly[key];
    }
    return totals;
  }, [treeRows]);

  const toggleCenter = useCallback((centerId: string) => {
    setCollapsedCenters((current) => {
      const next = new Set(current);
      if (next.has(centerId)) next.delete(centerId);
      else next.add(centerId);
      return next;
    });
  }, []);

  const handleSave = useCallback(
    async (centroLucroId: string, monthly: MonthValues) => {
      const saved = await repo.saveCentroValor(orcamento.id, centroLucroId, monthly);
      setValores((current) => [
        ...current.filter((value) => value.centroLucroId !== centroLucroId),
        saved,
      ]);
    },
    [orcamento.id],
  );

  if (loading) {
    return (
      <div className="flex h-40 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (loadError) {
    return (
      <p className="rounded-md border p-4 text-sm text-destructive">
        Não foi possível carregar os centros de custo: {loadError}
      </p>
    );
  }

  if (!orcamento.unidadeId || treeRows.length === 0) {
    return (
      <p className="rounded-md border p-4 text-sm text-muted-foreground">
        Nenhum centro de custo vinculado à unidade {orcamento.unidadeNome}.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Previsão mensal por centro de custo — {orcamento.unidadeNome}
      </p>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b bg-muted/40">
              <th className="px-3 py-2 text-left text-xs font-semibold">Centro de custo</th>
              {MONTHS.map(({ key, label }) => (
                <th key={key} className="px-1 py-2 text-right text-xs font-semibold">
                  {label}
                </th>
              ))}
              <th className="border-l px-3 py-2 text-right text-xs font-semibold">Total</th>
              <th className="w-12" />
            </tr>
          </thead>
          <tbody>
            {treeRows.map((row) => (
              <CenterBudgetRow
                key={row.id}
                row={row}
                moeda={moeda}
                readOnly={readOnly}
                expanded={!collapsedCenters.has(row.id)}
                hidden={!visibleTreeRowIds.has(row.id)}
                onToggle={toggleCenter}
                onSave={handleSave}
              />
            ))}
            <tr className="border-t-2 bg-muted/30 font-semibold">
              <td className="px-3 py-2 text-sm font-bold">Total Geral</td>
              {MONTHS.map(({ key }) => (
                <td key={key} className="px-1 py-2 text-right text-xs tabular-nums">
                  {formatAmount(totalMensal[key])}
                </td>
              ))}
              <td className="border-l bg-muted/40 px-3 py-2 text-right text-xs font-bold tabular-nums">
                {formatCurrency(
                  MONTHS.reduce((sum, { key }) => sum + totalMensal[key], 0),
                  moeda,
                )}
              </td>
              <td />
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
