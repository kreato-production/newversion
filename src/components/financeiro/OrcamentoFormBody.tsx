'use client';

import { useEffect, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { RecordFormBodyProps } from '@/components/shared/RecordFormPage';
import {
  ConfigurableFieldGrid,
  FieldAsterisk,
  useFormFieldConfig,
} from '@/hooks/useFormFieldConfig';
import { useToast } from '@/hooks/use-toast';
import type { Orcamento } from '@/modules/financeiro/orcamento.api';
import { ApiUnidadesRepository } from '@/modules/unidades/unidades.api.repository';
import type { UnidadeNegocio } from '@/modules/unidades/unidades.types';
import { OrcamentoCentrosPanel } from './OrcamentoCentrosPanel';

const currentYear = new Date().getFullYear();
const YEAR_OPTIONS = Array.from({ length: 7 }, (_, i) => currentYear - 2 + i);
const unidadesRepo = new ApiUnidadesRepository();

export interface OrcamentoHeaderInput {
  id?: string;
  unidadeId: string;
  ano: number;
  descricao: string;
}

/**
 * Orçamento header fields; in edit mode monthly cost-center values appear below.
 */
export function OrcamentoFormBody({
  formId,
  data,
  readOnly,
  onSubmit,
}: RecordFormBodyProps<Orcamento, OrcamentoHeaderInput>) {
  const editing = data;
  const [unidades, setUnidades] = useState<UnidadeNegocio[]>([]);
  const [loadingUnidades, setLoadingUnidades] = useState(true);
  const [unidadeId, setUnidadeId] = useState(() => editing?.unidadeId ?? '');
  const [ano, setAno] = useState(() => editing?.ano ?? currentYear);
  const [descricao, setDescricao] = useState(() => editing?.descricao ?? '');
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();
  const { getAsterisk, validate, fieldLabel, fieldLayout } = useFormFieldConfig('orcamento');

  useEffect(() => {
    let active = true;
    void unidadesRepo
      .list()
      .then((items) => {
        if (active) setUnidades(items);
      })
      .catch((error: unknown) => {
        if (!active) return;
        console.error('Error loading business units for budget:', error);
        toast({
          title: 'Erro ao carregar unidades de negócio.',
          description: error instanceof Error ? error.message : String(error),
          variant: 'destructive',
        });
      })
      .finally(() => {
        if (active) setLoadingUnidades(false);
      });
    return () => {
      active = false;
    };
  }, [toast]);

  const isValid = !!unidadeId && Number.isInteger(ano) && ano >= 2000 && ano <= 2100;

  const handleSave = async () => {
    if (readOnly || isSaving || !isValid) return;
    if (!validate({ unidadeId, ano, descricao })) return;
    setIsSaving(true);
    try {
      await onSubmit({ id: editing?.id, unidadeId, ano, descricao });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <form
        id={formId}
        onSubmit={(event) => {
          event.preventDefault();
          void handleSave();
        }}
      >
        <ConfigurableFieldGrid className="py-2">
          <div className="space-y-2" {...fieldLayout('unidadeId')}>
            <Label>
              {fieldLabel('unidadeId', 'Unidade de Negócio')}
              <FieldAsterisk type={getAsterisk('unidadeId', true)} />
            </Label>
            <Select
              value={unidadeId || undefined}
              onValueChange={(value) => value && setUnidadeId(value)}
              disabled={readOnly || loadingUnidades}
            >
              <SelectTrigger>
                <SelectValue
                  placeholder={loadingUnidades ? 'Carregando unidades...' : 'Selecione a unidade'}
                />
              </SelectTrigger>
              <SelectContent>
                {unidades.map((unidade) => (
                  <SelectItem key={unidade.id} value={unidade.id}>
                    {unidade.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2" {...fieldLayout('ano')}>
            <Label>
              {fieldLabel('ano', 'Ano')}
              <FieldAsterisk type={getAsterisk('ano', true)} />
            </Label>
            <Select
              value={String(ano)}
              onValueChange={(v) => setAno(Number(v))}
              disabled={readOnly}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {YEAR_OPTIONS.map((y) => (
                  <SelectItem key={y} value={String(y)}>
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2" {...fieldLayout('descricao')}>
            <Label>
              {fieldLabel('descricao', 'Descrição')}
              <FieldAsterisk type={getAsterisk('descricao')} />
            </Label>
            <Input
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Descrição opcional..."
              disabled={readOnly}
            />
          </div>
        </ConfigurableFieldGrid>
      </form>

      {editing && <OrcamentoCentrosPanel orcamento={editing} readOnly={readOnly} />}
    </div>
  );
}
