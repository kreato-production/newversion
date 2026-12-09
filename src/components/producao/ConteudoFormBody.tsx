import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, Wand2, CalendarIcon, LayoutList } from 'lucide-react';
import { format, parseISO, addDays, getDay, differenceInDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { SearchableSelect } from '@/components/shared/SearchableSelect';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/hooks/use-toast';
import { usePermissions } from '@/hooks/usePermissions';
import {
  FieldAsterisk,
  useFormFieldConfig,
  ConfigurableFieldGrid,
} from '@/hooks/useFormFieldConfig';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import { getCurrencyByCode } from '@/lib/currencies';
import { conteudosRepository } from '@/modules/conteudos/conteudos.repository.provider';
import { conteudosRelacionamentosApi } from '@/modules/conteudos/conteudos-relacionamentos.api';
import {
  generateCodigoConteudo,
  type Conteudo,
  type ConteudoInput,
} from '@/modules/conteudos/conteudos.types';
import { gravacoesRepository } from '@/modules/gravacoes/gravacoes.repository.provider';
import { gravacoesRelacionamentosApi } from '@/modules/gravacoes/gravacoes-relacionamentos.api';
import type { Gravacao } from '@/modules/gravacoes/gravacoes.types';
import { ElencoTab } from './ElencoTab';
import type { RecordFormBodyProps } from '@/components/shared/RecordFormPage';
import { ConteudoTerceirosTab } from './ConteudoTerceirosTab';
import { ConteudoCustosBackendTab } from './ConteudoCustosBackendTab';
import { ConteudoEspacosTab } from './ConteudoEspacosTab';
import { EtapasTab, type Etapa } from './EtapasTab';
import { PlanoProducaoModal } from './PlanoProducaoModal';

type FormState = {
  codigoExterno: string;
  descricao: string;
  quantidadeEpisodios: string;
  centroLucroId: string;
  unidadeNegocioId: string;
  programaId: string;
  tipoConteudo: string;
  classificacao: string;
  anoProducao: string;
  sinopse: string;
  orcamento: string;
  tabelaPrecoId: string;
  frequenciaDataInicio: string;
  frequenciaDataFim: string;
  frequenciaDiasSemana: number[];
};

const DAY_LABELS = [
  { value: 0, label: 'Dom' },
  { value: 1, label: 'Seg' },
  { value: 2, label: 'Ter' },
  { value: 3, label: 'Qua' },
  { value: 4, label: 'Qui' },
  { value: 5, label: 'Sex' },
  { value: 6, label: 'Sab' },
];

function calculateFrequencyDates(startStr: string, endStr: string, days: number[]): string[] {
  if (!startStr || !endStr || days.length === 0) return [];
  const start = parseISO(startStr);
  const end = parseISO(endStr);
  const dates: string[] = [];
  const totalDays = differenceInDays(end, start);
  for (let i = 0; i <= totalDays; i += 1) {
    const current = addDays(start, i);
    if (days.includes(getDay(current))) {
      dates.push(format(current, 'yyyy-MM-dd'));
    }
  }
  return dates;
}

function toFormData(data: Conteudo | null): FormState {
  if (!data) {
    return {
      codigoExterno: generateCodigoConteudo(),
      descricao: '',
      quantidadeEpisodios: '',
      centroLucroId: '',
      unidadeNegocioId: '',
      programaId: '',
      tipoConteudo: '',
      classificacao: '',
      anoProducao: '',
      sinopse: '',
      orcamento: '',
      tabelaPrecoId: '',
      frequenciaDataInicio: '',
      frequenciaDataFim: '',
      frequenciaDiasSemana: [],
    };
  }
  return {
    codigoExterno: data.codigoExterno || '',
    descricao: data.descricao || '',
    quantidadeEpisodios: String(data.quantidadeEpisodios || ''),
    centroLucroId: data.centroLucroId || '',
    unidadeNegocioId: data.unidadeNegocioId || '',
    programaId: data.programaId || '',
    tipoConteudo: data.tipoConteudo || '',
    classificacao: data.classificacao || '',
    anoProducao: data.anoProducao || '',
    sinopse: data.sinopse || '',
    orcamento: String(data.orcamento || ''),
    tabelaPrecoId: data.tabelaPrecoId || '',
    frequenciaDataInicio: data.frequenciaDataInicio || '',
    frequenciaDataFim: data.frequenciaDataFim || '',
    frequenciaDiasSemana: data.frequenciaDiasSemana || [],
  };
}

/**
 * Fields of the Conteúdo cadastro (dados gerais, etapas and, once saved, espaços, elenco,
 * terceiros, custos and gravações), inside a `RecordFormPage`.
 */
export const ConteudoFormBody = ({
  formId,
  data,
  readOnly,
  onSubmit,
}: RecordFormBodyProps<Conteudo, ConteudoInput>) => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { toast } = useToast();
  const { isVisible } = usePermissions();
  const { getAsterisk, validate, fieldLabel, fieldLayout } = useFormFieldConfig('conteudo');
  const [isGenerating, setIsGenerating] = useState(false);
  const [showNoEspacoAlert, setShowNoEspacoAlert] = useState(false);
  const [etapas, setEtapas] = useState<Etapa[]>(() => data?.etapas ?? []);
  const [showPlanoProducao, setShowPlanoProducao] = useState(false);
  const [formData, setFormData] = useState<FormState>(() => toFormData(data));
  const [centrosLucro, setCentrosLucro] = useState<
    { id: string; nome: string; parentId: string | null; status: string }[]
  >([]);
  const [unidades, setUnidades] = useState<{ id: string; nome: string; moeda?: string | null }[]>(
    [],
  );
  const [tipos, setTipos] = useState<{ id: string; nome: string }[]>([]);
  const [classificacoes, setClassificacoes] = useState<{ id: string; nome: string }[]>([]);
  const [statusList, setStatusList] = useState<{ id: string; nome: string; cor: string }[]>([]);
  const [centroLucroUnidades, setCentroLucroUnidades] = useState<
    { centroLucroId: string; unidadeNegocioId: string }[]
  >([]);
  const [tabelasPreco, setTabelasPreco] = useState<
    { id: string; nome: string; unidadeNegocioId: string | null }[]
  >([]);
  const [programas, setProgramas] = useState<
    { id: string; nome: string; unidadeNegocioId: string | null }[]
  >([]);
  const [gravacoes, setGravacoes] = useState<Gravacao[]>([]);

  const filteredCentrosLucro = useMemo(() => {
    if (!formData.unidadeNegocioId) return [];
    const allowedCentroIds = new Set(
      centroLucroUnidades
        .filter((item) => item.unidadeNegocioId === formData.unidadeNegocioId)
        .map((item) => item.centroLucroId),
    );
    return centrosLucro.filter((item) => allowedCentroIds.has(item.id));
  }, [centroLucroUnidades, centrosLucro, formData.unidadeNegocioId]);

  const filteredProgramas = useMemo(() => {
    if (!formData.unidadeNegocioId) return [];
    return programas.filter((item) => item.unidadeNegocioId === formData.unidadeNegocioId);
  }, [formData.unidadeNegocioId, programas]);

  const filteredTabelasPreco = useMemo(() => {
    if (!formData.unidadeNegocioId) return [];
    return tabelasPreco.filter((item) => item.unidadeNegocioId === formData.unidadeNegocioId);
  }, [formData.unidadeNegocioId, tabelasPreco]);

  const selectedCurrency = useMemo(() => {
    const unidade = unidades.find((item) => item.id === formData.unidadeNegocioId);
    return unidade?.moeda || 'BRL';
  }, [formData.unidadeNegocioId, unidades]);

  const hierarchicalCentros = useMemo(() => {
    const buildHierarchy = (
      items: typeof filteredCentrosLucro,
      parentId: string | null = null,
      level = 0,
    ): { id: string; nome: string; displayName: string }[] => {
      const children = items.filter((item) => item.parentId === parentId);
      return children.flatMap((child) => {
        const prefix = level > 0 ? `${'| '.repeat(level - 1)}|- ` : '';
        return [
          { id: child.id, nome: child.nome, displayName: `${prefix}${child.nome}` },
          ...buildHierarchy(items, child.id, level + 1),
        ];
      });
    };

    return buildHierarchy(filteredCentrosLucro);
  }, [filteredCentrosLucro]);

  const frequencyDates = useMemo(
    () =>
      calculateFrequencyDates(
        formData.frequenciaDataInicio,
        formData.frequenciaDataFim,
        formData.frequenciaDiasSemana,
      ),
    [formData.frequenciaDataFim, formData.frequenciaDataInicio, formData.frequenciaDiasSemana],
  );

  useEffect(() => {
    if (frequencyDates.length > 0) {
      setFormData((prev) => ({ ...prev, quantidadeEpisodios: String(frequencyDates.length) }));
    }
  }, [frequencyDates]);

  const loadOptions = useCallback(async () => {
    try {
      const options = await conteudosRepository.listOptions(user?.unidadeIds);
      setCentrosLucro(options.centrosLucro);
      setUnidades(options.unidades);
      setTipos(options.tipos);
      setClassificacoes(options.classificacoes);
      setStatusList(options.statusList);
      setCentroLucroUnidades(options.centroLucroUnidades);
      setTabelasPreco(options.tabelasPreco);
      setProgramas(options.programas);
    } catch (error) {
      console.error('Error loading conteudo backend options:', error);
      toast({
        title: t('common.error'),
        description: 'Erro ao carregar as opcoes do conteudo.',
        variant: 'destructive',
      });
    }
  }, [t, toast, user?.unidadeIds]);

  const loadGravacoes = useCallback(
    async (conteudoId: string) => {
      try {
        const items = await gravacoesRepository.list(user?.unidadeIds);
        setGravacoes(items.filter((item) => item.conteudoId === conteudoId));
      } catch (error) {
        console.error('Error loading conteudo gravacoes:', error);
        setGravacoes([]);
      }
    },
    [user?.unidadeIds],
  );

  useEffect(() => {
    void loadOptions();
  }, [loadOptions]);

  // Edit mode: the gravações generated from this conteúdo.
  useEffect(() => {
    if (data) void loadGravacoes(data.id);
  }, [data, loadGravacoes]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (readOnly) return;

    const unidadeSelecionada = unidades.find((item) => item.id === formData.unidadeNegocioId);
    const centroSelecionado = centrosLucro.find((item) => item.id === formData.centroLucroId);
    const tipoSelecionado = tipos.find((item) => item.nome === formData.tipoConteudo);
    const classificacaoSelecionada = classificacoes.find(
      (item) => item.nome === formData.classificacao,
    );

    if (!formData.descricao.trim()) {
      toast({
        title: t('common.error'),
        description: t('field.descriptionRequired'),
        variant: 'destructive',
      });
      return;
    }

    const camposValidos = validate({
      codigoExterno: formData.codigoExterno,
      descricao: formData.descricao,
      // Numeric fields start at 0/empty: zero counts as not filled in when required.
      quantidadeEpisodios: parseInt(formData.quantidadeEpisodios, 10) || null,
      unidadeNegocio: formData.unidadeNegocioId,
      programaId: formData.programaId,
      centroLucro: formData.centroLucroId,
      tipoConteudo: formData.tipoConteudo,
      classificacao: formData.classificacao,
      anoProducao: formData.anoProducao,
      sinopse: formData.sinopse,
      orcamento: parseFloat(formData.orcamento) || null,
      tabelaPrecoId: formData.tabelaPrecoId,
      frequenciaDataInicio: formData.frequenciaDataInicio,
      frequenciaDataFim: formData.frequenciaDataFim,
      frequenciaDiasSemana: formData.frequenciaDiasSemana,
    });
    if (!camposValidos) return;

    const payload: ConteudoInput = {
      id: data?.id,
      codigoExterno: formData.codigoExterno,
      descricao: formData.descricao,
      quantidadeEpisodios: parseInt(formData.quantidadeEpisodios, 10) || 0,
      centroLucro: centroSelecionado?.nome || data?.centroLucro || '',
      centroLucroId: formData.centroLucroId || data?.centroLucroId,
      unidadeNegocio: unidadeSelecionada?.nome || data?.unidadeNegocio || '',
      unidadeNegocioId: formData.unidadeNegocioId || data?.unidadeNegocioId,
      programaId: formData.programaId || data?.programaId || undefined,
      tipoConteudo: formData.tipoConteudo,
      tipoConteudoId: tipoSelecionado?.id || data?.tipoConteudoId,
      classificacao: formData.classificacao,
      classificacaoId: classificacaoSelecionada?.id || data?.classificacaoId,
      anoProducao: formData.anoProducao,
      sinopse: formData.sinopse,
      tabelaPrecoId: formData.tabelaPrecoId || undefined,
      frequenciaDataInicio: formData.frequenciaDataInicio || undefined,
      frequenciaDataFim: formData.frequenciaDataFim || undefined,
      frequenciaDiasSemana:
        formData.frequenciaDiasSemana.length > 0 ? formData.frequenciaDiasSemana : undefined,
      orcamento: parseFloat(formData.orcamento) || 0,
      etapas,
    };

    await onSubmit(payload);
  };

  const doGenerateGravacoes = async () => {
    if (!data?.id) return;
    setIsGenerating(true);
    try {
      const response = await conteudosRelacionamentosApi.generateGravacoes(data.id);
      const novasGravacoes = response.items.map(
        (item) =>
          ({
            id: item.id,
            codigo: item.codigo,
            codigoExterno: item.codigoExterno || '',
            nome: item.nome,
            unidadeNegocioId: data.unidadeNegocioId || '',
            unidadeNegocio:
              unidades.find((u) => u.id === formData.unidadeNegocioId)?.nome ||
              data.unidadeNegocio ||
              '',
            centroLucro:
              centrosLucro.find((c) => c.id === formData.centroLucroId)?.nome ||
              data.centroLucro ||
              '',
            classificacao: formData.classificacao,
            tipoConteudo: formData.tipoConteudo,
            descricao: '',
            status: item.status || '',
            dataPrevista: item.dataPrevista || '',
            dataCadastro: item.dataCadastro
              ? new Date(item.dataCadastro).toLocaleDateString('pt-BR')
              : '',
            conteudoId: data.id,
            orcamento: 0,
            programaId: formData.programaId || '',
            programa: '',
          }) as Gravacao,
      );

      setGravacoes((prev) => [...prev, ...novasGravacoes]);
      toast({
        title: t('common.success'),
        description: `${novasGravacoes.length} ${t('field.recordingsGenerated')}`,
      });

      // Calcula custos imediatamente para cada gravação gerada
      void Promise.allSettled(
        novasGravacoes.map((g) => gravacoesRelacionamentosApi.getCustos(g.id)),
      );
    } catch (error) {
      console.error('Error generating conteudo gravacoes:', error);
      toast({
        title: t('common.error'),
        description: t('field.contentSaveError'),
        variant: 'destructive',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateGravacoes = async () => {
    if (!data?.id) {
      toast({
        title: t('common.error'),
        description: t('field.saveBeforeGenerating'),
        variant: 'destructive',
      });
      return;
    }

    const quantidade = parseInt(formData.quantidadeEpisodios, 10);
    if (!quantidade || quantidade <= 0) {
      toast({
        title: t('common.error'),
        description: t('field.defineEpisodesFirst'),
        variant: 'destructive',
      });
      return;
    }

    if (gravacoes.length >= quantidade) {
      toast({
        title: t('common.error'),
        description: t('field.allRecordingsGenerated'),
        variant: 'destructive',
      });
      return;
    }

    // Verifica se há espaços atribuídos ao conteúdo
    try {
      const espacos = await conteudosRelacionamentosApi.listEspacos(data.id);
      if (espacos.length === 0) {
        setShowNoEspacoAlert(true);
        return;
      }
    } catch {
      // Em caso de erro ao verificar espaços, prossegue com a geração
    }

    await doGenerateGravacoes();
  };

  const getStatusColor = (statusNome: string) =>
    statusList.find((item) => item.nome === statusNome)?.cor;

  const visibleTabs: { value: string; label: string }[] = [
    { value: 'dadosGerais', label: t('contentTab.generalData') },
    { value: 'etapas', label: 'Etapas' },
  ];
  if (data) {
    if (isVisible('Produção', 'Conteúdo', '-', 'Tabulador "Espaços"'))
      visibleTabs.push({ value: 'espacos', label: 'Espaços' });
    if (isVisible('Produção', 'Conteúdo', '-', 'Tabulador "Elenco"'))
      visibleTabs.push({ value: 'elenco', label: t('field.cast') });
    if (isVisible('Produção', 'Conteúdo', '-', 'Tabulador "Terceiros"'))
      visibleTabs.push({ value: 'terceiros', label: t('contentTab.thirdParties') });
    if (isVisible('Produção', 'Conteúdo', '-', 'Tabulador "Custos"'))
      visibleTabs.push({ value: 'custos', label: t('field.costs') });
    if (isVisible('Produção', 'Conteúdo', '-', 'Tabulador "Gravações"'))
      visibleTabs.push({ value: 'gravacoes', label: t('field.recordings') });
  }

  return (
    <>
      <form id={formId} onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowPlanoProducao(true)}
            disabled={etapas.length === 0}
          >
            <LayoutList className="h-4 w-4 mr-2" />
            Plano de Produção
          </Button>
        </div>
        <Tabs defaultValue="dadosGerais">
          <TabsList
            className="grid w-full"
            style={{ gridTemplateColumns: `repeat(${visibleTabs.length}, minmax(0, 1fr))` }}
          >
            {visibleTabs.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value}>
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="dadosGerais" className="mt-4 space-y-4">
            <ConfigurableFieldGrid>
              <div className="space-y-1.5" {...fieldLayout('codigoExterno')}>
                <Label htmlFor="codigoExterno">
                  {fieldLabel('codigoExterno', t('common.externalCode'))}{' '}
                  <FieldAsterisk type={getAsterisk('codigoExterno')} />
                </Label>
                <Input
                  id="codigoExterno"
                  value={formData.codigoExterno}
                  onChange={(event) =>
                    setFormData((prev) => ({
                      ...prev,
                      codigoExterno: event.target.value.slice(0, 10),
                    }))
                  }
                  maxLength={10}
                  disabled={readOnly}
                />
              </div>
              <div className="space-y-1.5" {...fieldLayout('descricao')}>
                <Label htmlFor="descricao">
                  {fieldLabel('descricao', t('common.description'))}{' '}
                  <FieldAsterisk type={getAsterisk('descricao', true)} />
                </Label>
                <Input
                  id="descricao"
                  value={formData.descricao}
                  onChange={(event) =>
                    setFormData((prev) => ({
                      ...prev,
                      descricao: event.target.value.slice(0, 100),
                    }))
                  }
                  maxLength={100}
                  disabled={readOnly}
                  required
                />
              </div>
              <div className="space-y-1.5" {...fieldLayout('quantidadeEpisodios')}>
                <Label htmlFor="quantidadeEpisodios">
                  {fieldLabel('quantidadeEpisodios', t('content.episodes'))}{' '}
                  <FieldAsterisk type={getAsterisk('quantidadeEpisodios')} />
                </Label>
                <Input
                  id="quantidadeEpisodios"
                  type="number"
                  value={formData.quantidadeEpisodios}
                  onChange={(event) =>
                    setFormData((prev) => ({
                      ...prev,
                      quantidadeEpisodios: event.target.value.slice(0, 5),
                    }))
                  }
                  readOnly={frequencyDates.length > 0 || readOnly}
                  className={frequencyDates.length > 0 ? 'bg-muted' : ''}
                />
              </div>

              <div className="space-y-1.5" {...fieldLayout('unidadeNegocio')}>
                <Label>
                  {fieldLabel('unidadeNegocio', t('recordings.businessUnit'))}{' '}
                  <FieldAsterisk type={getAsterisk('unidadeNegocio')} />
                </Label>
                <SearchableSelect
                  options={unidades.map((item) => ({ value: item.id, label: item.nome }))}
                  value={formData.unidadeNegocioId}
                  onValueChange={(value) =>
                    setFormData((prev) => ({
                      ...prev,
                      unidadeNegocioId: value,
                      centroLucroId: '',
                      tabelaPrecoId: '',
                      programaId: '',
                    }))
                  }
                  placeholder={t('common.select')}
                  searchPlaceholder="Pesquisar unidade..."
                  disabled={readOnly}
                />
              </div>
              <div className="space-y-1.5" {...fieldLayout('centroLucro')}>
                <Label>
                  {fieldLabel('centroLucro', t('recordings.profitCenter'))}{' '}
                  <FieldAsterisk type={getAsterisk('centroLucro')} />
                </Label>
                <SearchableSelect
                  options={hierarchicalCentros.map((item) => ({
                    value: item.id,
                    label: item.nome,
                    displayLabel: item.displayName,
                  }))}
                  value={formData.centroLucroId}
                  onValueChange={(value) =>
                    setFormData((prev) => ({ ...prev, centroLucroId: value }))
                  }
                  placeholder={
                    !formData.unidadeNegocioId ? t('field.selectUnitFirst') : t('common.select')
                  }
                  searchPlaceholder="Pesquisar centro de custos..."
                  disabled={!formData.unidadeNegocioId || readOnly}
                />
              </div>
              <div className="space-y-1.5" {...fieldLayout('tabelaPrecoId')}>
                <Label>
                  {fieldLabel('tabelaPrecoId', 'Tabela de Preco')}{' '}
                  <FieldAsterisk type={getAsterisk('tabelaPrecoId')} />
                </Label>
                <SearchableSelect
                  options={filteredTabelasPreco.map((item) => ({
                    value: item.id,
                    label: item.nome,
                  }))}
                  value={formData.tabelaPrecoId}
                  onValueChange={(value) =>
                    setFormData((prev) => ({ ...prev, tabelaPrecoId: value }))
                  }
                  placeholder={
                    !formData.unidadeNegocioId ? t('field.selectUnitFirst') : t('common.select')
                  }
                  searchPlaceholder="Pesquisar tabela de preco..."
                  disabled={!formData.unidadeNegocioId || readOnly}
                />
              </div>

              <div className="space-y-1.5" {...fieldLayout('programaId')}>
                <Label>
                  {fieldLabel('programaId', 'Programa')}{' '}
                  <FieldAsterisk type={getAsterisk('programaId')} />
                </Label>
                <SearchableSelect
                  options={filteredProgramas.map((item) => ({
                    value: item.id,
                    label: item.nome,
                  }))}
                  value={formData.programaId}
                  onValueChange={(value) => setFormData((prev) => ({ ...prev, programaId: value }))}
                  placeholder={
                    !formData.unidadeNegocioId ? t('field.selectUnitFirst') : t('common.select')
                  }
                  searchPlaceholder="Pesquisar programa..."
                  disabled={!formData.unidadeNegocioId || readOnly}
                />
              </div>
              <div className="space-y-1.5" {...fieldLayout('tipoConteudo')}>
                <Label>
                  {fieldLabel('tipoConteudo', t('content.contentType'))}{' '}
                  <FieldAsterisk type={getAsterisk('tipoConteudo')} />
                </Label>
                <SearchableSelect
                  options={tipos.map((item) => ({ value: item.nome, label: item.nome }))}
                  value={formData.tipoConteudo}
                  onValueChange={(value) =>
                    setFormData((prev) => ({ ...prev, tipoConteudo: value }))
                  }
                  placeholder={t('common.select')}
                  searchPlaceholder="Pesquisar tipo..."
                  disabled={readOnly}
                />
              </div>
              <div className="space-y-1.5" {...fieldLayout('classificacao')}>
                <Label>
                  {fieldLabel('classificacao', t('content.classification'))}{' '}
                  <FieldAsterisk type={getAsterisk('classificacao')} />
                </Label>
                <SearchableSelect
                  options={classificacoes.map((item) => ({
                    value: item.nome,
                    label: item.nome,
                  }))}
                  value={formData.classificacao}
                  onValueChange={(value) =>
                    setFormData((prev) => ({ ...prev, classificacao: value }))
                  }
                  placeholder={t('common.select')}
                  searchPlaceholder="Pesquisar classificacao..."
                  disabled={readOnly}
                />
              </div>
              <div className="space-y-1.5" {...fieldLayout('anoProducao')}>
                <Label htmlFor="anoProducao">
                  {fieldLabel('anoProducao', t('content.productionYear'))}{' '}
                  <FieldAsterisk type={getAsterisk('anoProducao')} />
                </Label>
                <Input
                  id="anoProducao"
                  value={formData.anoProducao}
                  onChange={(event) =>
                    setFormData((prev) => ({
                      ...prev,
                      anoProducao: event.target.value.slice(0, 4),
                    }))
                  }
                  maxLength={4}
                  disabled={readOnly}
                />
              </div>

              <div className="space-y-1.5" {...fieldLayout('sinopse')}>
                <Label htmlFor="sinopse">
                  {fieldLabel('sinopse', t('content.synopsis'))}{' '}
                  <FieldAsterisk type={getAsterisk('sinopse')} />
                </Label>
                <Textarea
                  id="sinopse"
                  value={formData.sinopse}
                  onChange={(event) =>
                    setFormData((prev) => ({ ...prev, sinopse: event.target.value }))
                  }
                  rows={3}
                  disabled={readOnly}
                />
              </div>
              <div className="space-y-1.5" {...fieldLayout('orcamento')}>
                <Label htmlFor="orcamento">
                  {fieldLabel('orcamento', t('field.budget'))} (
                  {getCurrencyByCode(selectedCurrency)?.symbol || selectedCurrency})
                  <FieldAsterisk type={getAsterisk('orcamento')} />
                </Label>
                <Input
                  id="orcamento"
                  type="number"
                  value={formData.orcamento}
                  onChange={(event) =>
                    setFormData((prev) => ({ ...prev, orcamento: event.target.value }))
                  }
                  disabled={!formData.unidadeNegocioId || readOnly}
                  step="0.01"
                  min="0"
                />
              </div>
            </ConfigurableFieldGrid>

            <div className="space-y-3 pt-4 border-t">
              <Label className="text-xs font-semibold">Frequencia Semanal</Label>
              <ConfigurableFieldGrid>
                <div className="space-y-1.5" {...fieldLayout('frequenciaDataInicio')}>
                  <Label className="text-xs">
                    {fieldLabel('frequenciaDataInicio', 'Data Inicio')}{' '}
                    <FieldAsterisk type={getAsterisk('frequenciaDataInicio')} />
                  </Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        className={cn(
                          'w-full justify-start text-left font-normal h-8 text-xs',
                          !formData.frequenciaDataInicio && 'text-muted-foreground',
                        )}
                        disabled={readOnly}
                      >
                        <CalendarIcon className="mr-2 h-3 w-3" />
                        {formData.frequenciaDataInicio
                          ? format(parseISO(formData.frequenciaDataInicio), 'dd/MM/yyyy')
                          : 'Selecione'}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={
                          formData.frequenciaDataInicio
                            ? parseISO(formData.frequenciaDataInicio)
                            : undefined
                        }
                        onSelect={(date) =>
                          setFormData((prev) => ({
                            ...prev,
                            frequenciaDataInicio: date ? format(date, 'yyyy-MM-dd') : '',
                          }))
                        }
                        initialFocus
                        className="p-3 pointer-events-auto"
                        locale={ptBR}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="space-y-1.5" {...fieldLayout('frequenciaDataFim')}>
                  <Label className="text-xs">
                    {fieldLabel('frequenciaDataFim', 'Data Fim')}{' '}
                    <FieldAsterisk type={getAsterisk('frequenciaDataFim')} />
                  </Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        className={cn(
                          'w-full justify-start text-left font-normal h-8 text-xs',
                          !formData.frequenciaDataFim && 'text-muted-foreground',
                        )}
                        disabled={readOnly}
                      >
                        <CalendarIcon className="mr-2 h-3 w-3" />
                        {formData.frequenciaDataFim
                          ? format(parseISO(formData.frequenciaDataFim), 'dd/MM/yyyy')
                          : 'Selecione'}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={
                          formData.frequenciaDataFim
                            ? parseISO(formData.frequenciaDataFim)
                            : undefined
                        }
                        onSelect={(date) =>
                          setFormData((prev) => ({
                            ...prev,
                            frequenciaDataFim: date ? format(date, 'yyyy-MM-dd') : '',
                          }))
                        }
                        disabled={(date) =>
                          formData.frequenciaDataInicio
                            ? date < parseISO(formData.frequenciaDataInicio)
                            : false
                        }
                        initialFocus
                        className="p-3 pointer-events-auto"
                        locale={ptBR}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="space-y-1.5" {...fieldLayout('frequenciaDiasSemana')}>
                  <Label className="text-xs">
                    {fieldLabel('frequenciaDiasSemana', 'Dias da Semana')}{' '}
                    <FieldAsterisk type={getAsterisk('frequenciaDiasSemana')} />
                  </Label>
                  <div className="flex gap-2 flex-wrap pt-1">
                    {DAY_LABELS.map((day) => (
                      <label key={day.value} className="flex items-center gap-1 cursor-pointer">
                        <Checkbox
                          checked={formData.frequenciaDiasSemana.includes(day.value)}
                          onCheckedChange={(checked) => {
                            if (readOnly) return;
                            setFormData((prev) => ({
                              ...prev,
                              frequenciaDiasSemana: checked
                                ? [...prev.frequenciaDiasSemana, day.value].sort()
                                : prev.frequenciaDiasSemana.filter((item) => item !== day.value),
                            }));
                          }}
                          disabled={readOnly}
                        />
                        <span className="text-xs">{day.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </ConfigurableFieldGrid>
              {frequencyDates.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  {frequencyDates.length} episodio(s) calculado(s) no periodo selecionado
                </p>
              )}
            </div>
          </TabsContent>

          <TabsContent value="etapas" className="mt-4">
            <EtapasTab etapas={etapas} onChange={setEtapas} readOnly={readOnly} />
          </TabsContent>

          {data && isVisible('Produção', 'Conteúdo', '-', 'Tabulador "Gravações"') && (
            <TabsContent value="gravacoes" className="mt-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">{t('content.contentRecordings')}</h3>
                <Button
                  type="button"
                  onClick={() => void handleGenerateGravacoes()}
                  disabled={isGenerating || readOnly}
                  className="gradient-primary hover:opacity-90"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      {t('common.generating')}
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-4 h-4 mr-2" />
                      {t('common.generate')}
                    </>
                  )}
                </Button>
              </div>

              {gravacoes.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground border rounded-lg">
                  <p>{t('field.noRecordings')}</p>
                  <p className="text-xs mt-1">{t('field.clickGenerate')}</p>
                </div>
              ) : (
                <div className="border rounded-lg overflow-hidden max-h-[300px] overflow-y-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-32">{t('common.code')}</TableHead>
                        <TableHead>{t('common.name')}</TableHead>
                        <TableHead className="w-32">{t('common.status')}</TableHead>
                        <TableHead className="w-32">Data Prevista</TableHead>
                        <TableHead className="w-32">{t('common.registrationDate')}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {gravacoes.map((gravacao) => {
                        const cor = getStatusColor(gravacao.status);
                        return (
                          <TableRow key={gravacao.id}>
                            <TableCell className="font-mono text-xs font-medium text-primary">
                              {gravacao.codigo}
                            </TableCell>
                            <TableCell className="font-medium">{gravacao.nome}</TableCell>
                            <TableCell>
                              <Badge
                                style={cor ? { backgroundColor: cor } : undefined}
                                className={cor ? 'text-white' : 'bg-muted text-muted-foreground'}
                              >
                                {gravacao.status || t('field.noStatus')}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {gravacao.dataPrevista
                                ? format(parseISO(gravacao.dataPrevista), 'dd/MM/yyyy')
                                : '-'}
                            </TableCell>
                            <TableCell>{gravacao.dataCadastro}</TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </TabsContent>
          )}

          {data && isVisible('Produção', 'Conteúdo', '-', 'Tabulador "Elenco"') && (
            <TabsContent value="elenco" className="mt-4">
              <ElencoTab entityId={data.id} storagePrefix="conteudo" />
            </TabsContent>
          )}
          {data && isVisible('Produção', 'Conteúdo', '-', 'Tabulador "Espaços"') && (
            <TabsContent value="espacos" className="mt-4">
              <ConteudoEspacosTab
                conteudoId={data.id}
                readOnly={readOnly}
                moeda={selectedCurrency}
              />
            </TabsContent>
          )}
          {data && isVisible('Produção', 'Conteúdo', '-', 'Tabulador "Terceiros"') && (
            <TabsContent value="terceiros" className="mt-4">
              <ConteudoTerceirosTab
                conteudoId={data.id}
                moeda={selectedCurrency}
                readOnly={readOnly}
              />
            </TabsContent>
          )}
          {data && isVisible('Produção', 'Conteúdo', '-', 'Tabulador "Custos"') && (
            <TabsContent value="custos" className="mt-4">
              <ConteudoCustosBackendTab conteudoId={data.id} conteudoNome={data.descricao} />
            </TabsContent>
          )}
        </Tabs>
      </form>

      <AlertDialog open={showNoEspacoAlert} onOpenChange={setShowNoEspacoAlert}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Nenhum espaço atribuído</AlertDialogTitle>
            <AlertDialogDescription>
              Este conteúdo não possui nenhum espaço atribuído. Deseja gerar as gravações mesmo
              assim?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setShowNoEspacoAlert(false)}>Não</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setShowNoEspacoAlert(false);
                void doGenerateGravacoes();
              }}
            >
              Sim
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <PlanoProducaoModal
        isOpen={showPlanoProducao}
        onClose={() => setShowPlanoProducao(false)}
        etapas={etapas}
        titulo={formData.descricao}
      />
    </>
  );
};
