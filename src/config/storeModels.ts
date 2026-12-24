import type {
  AppointmentStatus,
  CatalogItem,
  LeadStatus,
  PreferredPeriod,
  ServiceLocationType,
  StoreType,
} from '../types/api';

export interface FunnelStageConfig {
  status: LeadStatus;
  label: string;
  shortLabel: string;
  description: string;
}

export interface StoreModelConfig {
  type: StoreType;
  label: string;
  catalogLabel: string;
  newItemLabel: string;
  funnelStages: FunnelStageConfig[];
}

export const STORE_MODEL_CONFIGS: Record<StoreType, StoreModelConfig> = {
  produto: {
    type: 'produto',
    label: 'Produtos e Varejo',
    catalogLabel: 'Produtos',
    newItemLabel: 'Novo produto',
    funnelStages: [
      {
        status: 'novo',
        label: 'Novo Pedido',
        shortLabel: 'Novo Pedido',
        description: 'Pedidos e dúvidas recém-chegadas',
      },
      {
        status: 'em_contato',
        label: 'Em Preparo / Rota',
        shortLabel: 'Em Preparo',
        description: 'Separação, pagamento ou envio em andamento',
      },
      {
        status: 'fechado',
        label: 'Concluído',
        shortLabel: 'Concluído',
        description: 'Pedido entregue e finalizado',
      },
    ],
  },
  veiculo: {
    type: 'veiculo',
    label: 'Veículos',
    catalogLabel: 'Veículos',
    newItemLabel: 'Novo veículo',
    funnelStages: [
      {
        status: 'novo',
        label: 'Novo Lead',
        shortLabel: 'Novo Lead',
        description: 'Interessados que acabaram de entrar',
      },
      {
        status: 'em_contato',
        label: 'Test Drive / Visita',
        shortLabel: 'Test Drive',
        description: 'Agendamento ou atendimento na loja',
      },
      {
        status: 'proposta_enviada',
        label: 'Negociação / Crédito',
        shortLabel: 'Negociação',
        description: 'Análise de ficha, troca ou financiamento',
      },
      {
        status: 'fechado',
        label: 'Venda Feita',
        shortLabel: 'Venda Feita',
        description: 'Veículo vendido e faturado',
      },
    ],
  },
  imovel: {
    type: 'imovel',
    label: 'Imóveis',
    catalogLabel: 'Imóveis',
    newItemLabel: 'Novo imóvel',
    funnelStages: [
      {
        status: 'novo',
        label: 'Novo Contato',
        shortLabel: 'Novo Contato',
        description: 'Interesse inicial no imóvel',
      },
      {
        status: 'em_contato',
        label: 'Visita Agendada',
        shortLabel: 'Visita',
        description: 'Visita presencial ou tour em andamento',
      },
      {
        status: 'proposta_enviada',
        label: 'Proposta & Docs',
        shortLabel: 'Proposta',
        description: 'Proposta formal e análise documental',
      },
      {
        status: 'fechado',
        label: 'Chave na Mão',
        shortLabel: 'Chave na Mão',
        description: 'Contrato assinado e entrega das chaves',
      },
    ],
  },
  servico: {
    type: 'servico',
    label: 'Serviços',
    catalogLabel: 'Serviços',
    newItemLabel: 'Novo serviço',
    funnelStages: [
      {
        status: 'novo',
        label: 'Nova Solicitação',
        shortLabel: 'Solicitação',
        description: 'Aguardando confirmação',
      },
      {
        status: 'em_contato',
        label: 'Agendamento Confirmado',
        shortLabel: 'Agendado',
        description: 'Data acertada com o cliente',
      },
      {
        status: 'proposta_enviada',
        label: 'Orçamento / Em Execução',
        shortLabel: 'Em Execução',
        description: 'Enviado ou em atendimento',
      },
      {
        status: 'fechado',
        label: 'Concluído & Pago',
        shortLabel: 'Concluído',
        description: 'Finalizado com sucesso',
      },
    ],
  },
};

export function normalizeStoreType(raw?: string): StoreType {
  if (raw === 'veiculo' || raw === 'imovel' || raw === 'produto' || raw === 'servico') {
    return raw;
  }
  return 'produto';
}

export function getStoreConfig(type?: string): StoreModelConfig {
  return STORE_MODEL_CONFIGS[normalizeStoreType(type)];
}

export function getLeadStatusLabel(storeType: string | undefined, status: LeadStatus | string): string {
  if (status === 'arquivado') return 'Arquivado';
  const cfg = getStoreConfig(storeType);
  const match = cfg.funnelStages.find((s) => s.status === status);
  if (match) return match.label;
  switch (status) {
    case 'novo':
      return 'Novo';
    case 'em_contato':
      return 'Em contato';
    case 'proposta_enviada':
      return 'Proposta enviada';
    case 'fechado':
      return 'Fechado';
    default:
      return status;
  }
}

export function getLeadStatusTone(status: LeadStatus | string): {
  text: string;
  bg: string;
  border: string;
} {
  switch (status) {
    case 'novo':
      return {
        text: 'text-blue-700 dark:text-blue-400',
        bg: 'bg-blue-50 dark:bg-blue-950/50',
        border: 'border-blue-200 dark:border-blue-800',
      };
    case 'em_contato':
      return {
        text: 'text-amber-700 dark:text-amber-400',
        bg: 'bg-amber-50 dark:bg-amber-950/50',
        border: 'border-amber-200 dark:border-amber-800',
      };
    case 'proposta_enviada':
      return {
        text: 'text-indigo-700 dark:text-indigo-400',
        bg: 'bg-indigo-50 dark:bg-indigo-950/50',
        border: 'border-indigo-200 dark:border-indigo-800',
      };
    case 'fechado':
      return {
        text: 'text-emerald-700 dark:text-emerald-400',
        bg: 'bg-emerald-50 dark:bg-emerald-950/50',
        border: 'border-emerald-200 dark:border-emerald-800',
      };
    case 'arquivado':
    default:
      return {
        text: 'text-slate-600 dark:text-slate-400',
        bg: 'bg-slate-100 dark:bg-slate-800',
        border: 'border-slate-200 dark:border-slate-700',
      };
  }
}

export const IMOVEL_TIPOS = [
  { value: 'apartamento', label: 'Apartamento' },
  { value: 'casa', label: 'Casa' },
  { value: 'cobertura', label: 'Cobertura' },
  { value: 'terreno', label: 'Terreno' },
  { value: 'comercial', label: 'Comercial' },
  { value: 'chacara', label: 'Chácara' },
  { value: 'loft', label: 'Loft' },
] as const;

export const IMOVEL_FINALIDADES = [
  { value: 'venda', label: 'Venda' },
  { value: 'aluguel', label: 'Aluguel' },
] as const;

export const PRODUTO_CONDICOES = [
  { value: 'novo', label: 'Novo' },
  { value: 'usado', label: 'Usado' },
  { value: 'reembalado', label: 'Reembalado' },
] as const;

export const SERVICO_PRECO_TIPOS = [
  { value: 'fixo', label: 'Preço fixo' },
  { value: 'a_partir_de', label: 'A partir de' },
  { value: 'sob_consulta', label: 'Sob consulta' },
] as const;

export const VEICULO_CAMBIOS = [
  { value: 'automatico', label: 'Automático' },
  { value: 'manual', label: 'Manual' },
  { value: 'cvt', label: 'CVT' },
  { value: 'automatizado', label: 'Automatizado' },
] as const;

export const VEICULO_COMBUSTIVEIS = [
  { value: 'flex', label: 'Flex' },
  { value: 'gasolina', label: 'Gasolina' },
  { value: 'etanol', label: 'Etanol' },
  { value: 'diesel', label: 'Diesel' },
  { value: 'eletrico', label: 'Elétrico' },
  { value: 'hibrido', label: 'Híbrido' },
] as const;

export const PREFERRED_PERIOD_OPTIONS: Array<{ value: PreferredPeriod; label: string }> = [
  { value: 'manha', label: 'Manhã (08h às 12h)' },
  { value: 'tarde', label: 'Tarde (13h às 18h)' },
  { value: 'noite', label: 'Noite (18h às 21h)' },
  { value: 'sabado', label: 'Sábado' },
];

export const SERVICE_LOCATION_OPTIONS: Array<{ value: ServiceLocationType; label: string }> = [
  { value: 'estabelecimento', label: 'No Estabelecimento / Escritório' },
  { value: 'domicilio', label: 'No Endereço do Cliente (Domicílio)' },
  { value: 'online', label: 'Atendimento Online (Videochamada)' },
];

export function formatPreferredPeriod(period?: PreferredPeriod | null): string {
  switch (period) {
    case 'manha':
      return 'Manhã (08h às 12h)';
    case 'tarde':
      return 'Tarde (13h às 18h)';
    case 'noite':
      return 'Noite (18h às 21h)';
    case 'sabado':
      return 'Sábado';
    default:
      return period || 'A combinar';
  }
}

export function formatServiceLocation(location?: ServiceLocationType | null): string {
  switch (location) {
    case 'online':
      return 'Atendimento Online (Videochamada)';
    case 'domicilio':
      return 'No Endereço do Cliente (Domicílio)';
    case 'estabelecimento':
    default:
      return 'No Estabelecimento / Escritório';
  }
}

export function formatAppointmentStatus(status?: AppointmentStatus | null): string {
  switch (status) {
    case 'confirmado':
      return 'Confirmado';
    case 'reagendado':
      return 'Reagendado';
    case 'pendente':
    default:
      return 'Pendente';
  }
}

export function formatPaymentMethod(method?: string | null): string {
  switch (method) {
    case 'pix':
      return 'Pix';
    case 'cartao':
    case 'cartao_credito':
      return 'Cartão de Crédito';
    case 'cartao_debito':
      return 'Cartão de Débito';
    case 'dinheiro':
      return 'Dinheiro';
    case 'financiamento':
      return 'Financiamento';
    case 'consorcio':
      return 'Consórcio';
    case 'troca_veiculo':
      return 'Veículo na Troca';
    case 'troca_imovel':
      return 'Imóvel na Troca';
    case 'a_vista':
      return 'À Vista';
    case 'outro':
      return 'Outro';
    default:
      return method || 'Não informado';
  }
}

export function pickItemField<T = string>(
  item: CatalogItem | null | undefined,
  keys: string[]
): T | undefined {
  if (!item) return undefined;
  const sources: Record<string, unknown>[] = [
    item,
    (item.details as Record<string, unknown>) || {},
    (item.specifications as Record<string, unknown>) || {},
    (item.attributes as Record<string, unknown>) || {},
  ];
  for (const src of sources) {
    for (const k of keys) {
      const val = src[k];
      if (val !== undefined && val !== null && val !== '') {
        return val as T;
      }
    }
  }
  return undefined;
}

export function getItemSummarySpecs(item: CatalogItem, storeType: StoreType): string[] {
  const parts: string[] = [];

  if (storeType === 'veiculo') {
    const brand = pickItemField<string>(item, ['brand', 'marca']);
    const model = pickItemField<string>(item, ['model', 'modelo']);
    const yearFab = pickItemField<string | number>(item, ['yearFab', 'yearFabrication', 'anoFabricacao']);
    const yearMod = pickItemField<string | number>(item, ['yearModel', 'anoModelo']);
    const km = pickItemField<string | number>(item, ['mileage', 'km']);
    const trans = pickItemField<string>(item, ['transmission', 'cambio']);

    if (brand || model) parts.push([brand, model].filter(Boolean).join(' '));
    if (yearFab || yearMod) parts.push([yearFab, yearMod].filter(Boolean).join('/'));
    if (km !== undefined) parts.push(`${Number(km).toLocaleString('pt-BR')} km`);
    if (trans) parts.push(trans);
  } else if (storeType === 'imovel') {
    const tipo = pickItemField<string>(item, ['propertyType', 'tipoImovel', 'tipo']);
    const finalidade = pickItemField<string>(item, ['transactionType', 'purpose', 'finalidade']);
    const area = pickItemField<string | number>(item, ['areaUtil', 'area']);
    const quartos = pickItemField<string | number>(item, ['bedrooms', 'quartos']);
    const bairro = pickItemField<string>(item, ['neighborhood', 'bairro']);
    const cidade = pickItemField<string>(item, ['city', 'cidade']);

    if (tipo) parts.push(tipo.charAt(0).toUpperCase() + tipo.slice(1));
    if (finalidade) parts.push(finalidade === 'aluguel' ? 'Aluguel' : 'Venda');
    if (area !== undefined) parts.push(`${area} m²`);
    if (quartos !== undefined) parts.push(`${quartos} qto${Number(quartos) === 1 ? '' : 's'}`);
    if (bairro || cidade) parts.push([bairro, cidade].filter(Boolean).join(', '));
  } else if (storeType === 'produto') {
    const cat = pickItemField<string>(item, ['category', 'categoria']);
    const sku = pickItemField<string>(item, ['sku']);
    const brand = pickItemField<string>(item, ['brand', 'marca']);
    const cond = pickItemField<string>(item, ['condition', 'condicao']);
    const stockQty = pickItemField<number | string>(item, ['stockQuantity', 'estoque']);
    const inStock = pickItemField<boolean>(item, ['inStock']);

    if (cat) parts.push(cat);
    if (sku) parts.push(`SKU: ${sku}`);
    if (brand) parts.push(brand);
    if (cond) parts.push(cond.charAt(0).toUpperCase() + cond.slice(1));
    if (inStock === false) {
      parts.push('Sem estoque');
    } else if (stockQty !== undefined) {
      parts.push(`${stockQty} un.`);
    }
  } else if (storeType === 'servico') {
    const cat = pickItemField<string>(item, ['category', 'categoria']);
    const priceType = pickItemField<string>(item, ['priceType', 'tipoPreco']);
    const duration = pickItemField<string>(item, ['estimatedDuration', 'duracaoEstimada']);

    if (cat) parts.push(cat);
    if (priceType === 'a_partir_de') parts.push('A partir de');
    else if (priceType === 'sob_consulta') parts.push('Sob consulta');
    else if (priceType === 'fixo') parts.push('Preço fixo');
    if (duration) parts.push(duration);
  }

  return parts;
}
