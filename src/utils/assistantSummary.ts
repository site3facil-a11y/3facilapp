import {
  getLeadStatusLabel,
  getStoreConfig,
  normalizeStoreType,
} from '../config/storeModels';
import type {
  DashboardCrmStats,
  Lead,
  LeadStatus,
  RecentLeadSummary,
  StoreType,
} from '../types/api';

export const ASSISTANT_WELCOME_STORAGE_KEY = '3facil_assistant_welcome_seen';
export const STALLED_THRESHOLD_HOURS = 48;
const STALLED_THRESHOLD_MS = STALLED_THRESHOLD_HOURS * 60 * 60 * 1000;

export type AssistantLeadLike = Pick<
  Lead,
  | 'id'
  | 'status'
  | 'preferredDate'
  | 'appointmentStatus'
  | 'unreadCount'
  | 'createdAt'
  | 'updatedAt'
  | 'lastMessageAt'
>;

export interface AssistantActionTarget {
  key: 'new_unhandled' | 'scheduled_today' | 'stalled';
  count: number;
  stage: LeadStatus;
  stageLabel: string;
  chipLabel: string;
}

export interface AssistantSummary {
  storeType: StoreType;
  storeLabel: string;
  newUnhandledCount: number;
  newUnhandledStage: LeadStatus;
  newUnhandledStageLabel: string;
  scheduledTodayCount: number;
  scheduledTodayStage: LeadStatus;
  scheduledTodayStageLabel: string;
  stalledCount: number;
  stalledStage: LeadStatus;
  stalledStageLabel: string;
  totalActionable: number;
  allCaughtUp: boolean;
  primaryStage: LeadStatus | '';
  primaryActionLabel: string;
  headline: string;
  actions: AssistantActionTarget[];
}

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function getSafeStorage(): StorageLike | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

function buildWelcomeStorageKey(storeId?: string | null): string {
  const cleanId = storeId?.trim();
  return cleanId
    ? `${ASSISTANT_WELCOME_STORAGE_KEY}::${cleanId}`
    : ASSISTANT_WELCOME_STORAGE_KEY;
}

export function readAssistantWelcomeSeen(
  storeId?: string | null,
  storage: StorageLike | null = getSafeStorage()
): boolean {
  try {
    const scopedKey = buildWelcomeStorageKey(storeId);
    if (storage?.getItem(scopedKey) === 'true') return true;
    return false;
  } catch {
    return false;
  }
}

export function markAssistantWelcomeSeen(
  storeId?: string | null,
  storage: StorageLike | null = getSafeStorage()
): void {
  try {
    const scopedKey = buildWelcomeStorageKey(storeId);
    storage?.setItem(scopedKey, 'true');
  } catch {
    // ignore storage errors
  }
}

export function getLocalIsoDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function extractDateIso(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const isoMatch = /^(\d{4}-\d{2}-\d{2})/.exec(trimmed);
  if (isoMatch) return isoMatch[1];
  const brMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (brMatch) return `${brMatch[3]}-${brMatch[2]}-${brMatch[1]}`;
  return null;
}

function parseTimestampMs(raw?: string | null): number | null {
  if (!raw) return null;
  const ms = new Date(raw).getTime();
  return Number.isFinite(ms) ? ms : null;
}

function getSegmentLeadNouns(storeType: StoreType): {
  newSingular: string;
  newPlural: string;
  scheduledSingular: string;
  scheduledPlural: string;
  stalledSingular: string;
  stalledPlural: string;
  allCaughtUpDetail: string;
} {
  switch (storeType) {
    case 'veiculo':
      return {
        newSingular: 'novo interessado',
        newPlural: 'novos interessados',
        scheduledSingular: 'visita/test drive agendado para hoje',
        scheduledPlural: 'visitas/test drives agendados para hoje',
        stalledSingular: 'negociação parada esperando ação',
        stalledPlural: 'negociações paradas esperando ação',
        allCaughtUpDetail: 'nenhum interessado novo sem retorno, visita de hoje ou negociação parada.',
      };
    case 'imovel':
      return {
        newSingular: 'novo contato',
        newPlural: 'novos contatos',
        scheduledSingular: 'visita agendada para hoje',
        scheduledPlural: 'visitas agendadas para hoje',
        stalledSingular: 'atendimento parado esperando ação',
        stalledPlural: 'atendimentos parados esperando ação',
        allCaughtUpDetail: 'nenhum contato novo sem resposta, visita de hoje ou negociação parada.',
      };
    case 'servico':
      return {
        newSingular: 'nova solicitação',
        newPlural: 'novas solicitações',
        scheduledSingular: 'atendimento agendado para hoje',
        scheduledPlural: 'atendimentos agendados para hoje',
        stalledSingular: 'atendimento parado esperando ação',
        stalledPlural: 'atendimentos parados esperando ação',
        allCaughtUpDetail: 'nenhuma solicitação nova sem retorno, horário de hoje ou orçamento parado.',
      };
    case 'produto':
    default:
      return {
        newSingular: 'novo pedido',
        newPlural: 'novos pedidos',
        scheduledSingular: 'agendamento para hoje',
        scheduledPlural: 'agendamentos para hoje',
        stalledSingular: 'pedido parado esperando ação',
        stalledPlural: 'pedidos parados esperando ação',
        allCaughtUpDetail: 'nenhum pedido novo sem resposta, entrega agendada de hoje ou atendimento parado.',
      };
  }
}

function getStageShortLabel(storeType: StoreType, status: LeadStatus): string {
  const cfg = getStoreConfig(storeType);
  const match = cfg.funnelStages.find((s) => s.status === status);
  return match?.shortLabel || getLeadStatusLabel(storeType, status);
}

function pickDominantStage(
  items: AssistantLeadLike[],
  validStages: LeadStatus[],
  fallbackStage: LeadStatus
): LeadStatus {
  if (items.length === 0) return fallbackStage;

  const counts = new Map<LeadStatus, number>();
  for (const item of items) {
    if (!validStages.includes(item.status)) continue;
    counts.set(item.status, (counts.get(item.status) ?? 0) + 1);
  }

  let bestStage = fallbackStage;
  let bestCount = -1;
  for (const [stage, count] of counts.entries()) {
    if (count > bestCount) {
      bestCount = count;
      bestStage = stage;
    }
  }
  return bestStage;
}

export function buildAssistantSummary(params: {
  storeType?: string;
  crmStats?: DashboardCrmStats | null;
  leads?: Array<AssistantLeadLike | RecentLeadSummary> | null;
  now?: Date;
}): AssistantSummary {
  const storeType = normalizeStoreType(params.storeType);
  const storeCfg = getStoreConfig(storeType);
  const validFunnelStages = storeCfg.funnelStages.map((s) => s.status);
  const nouns = getSegmentLeadNouns(storeType);
  const now = params.now ?? new Date();
  const todayIso = getLocalIsoDate(now);

  // Deduplica leads reais por id
  const uniqueLeads: AssistantLeadLike[] = [];
  const seenIds = new Set<string>();
  for (const item of params.leads ?? []) {
    if (!item || !item.id || seenIds.has(item.id)) continue;
    seenIds.add(item.id);
    uniqueLeads.push(item as AssistantLeadLike);
  }

  // 1) Leads novos que chegaram e ainda não foram atendidos (primeira etapa do funil)
  const newFromStats = params.crmStats?.byStatus?.novo;
  const newUnhandledCount =
    typeof newFromStats === 'number' && Number.isFinite(newFromStats)
      ? Math.max(0, newFromStats)
      : uniqueLeads.filter((l) => l.status === 'novo').length;
  const newUnhandledStage: LeadStatus = 'novo';
  const newUnhandledStageLabel = getLeadStatusLabel(storeType, newUnhandledStage);

  // 2) Agendados de hoje (ativos, não concluídos nem arquivados)
  const scheduledTodayLeads = uniqueLeads.filter((l) => {
    if (l.status === 'fechado' || l.status === 'arquivado') return false;
    return extractDateIso(l.preferredDate) === todayIso;
  });
  const scheduledTodayCount = scheduledTodayLeads.length;
  const defaultScheduledStage: LeadStatus = validFunnelStages.includes('em_contato')
    ? 'em_contato'
    : 'novo';
  const scheduledTodayStage = pickDominantStage(
    scheduledTodayLeads,
    validFunnelStages,
    defaultScheduledStage
  );
  const scheduledTodayStageLabel = getLeadStatusLabel(storeType, scheduledTodayStage);

  // 3) Leads parados esperando ação (etapas intermediárias ativas com mensagem não lida ou >= 48h sem retorno,
  //    excluindo quem já está em 'novo' e quem tem agendamento para hoje/futuro)
  const intermediateStages: LeadStatus[] = validFunnelStages.filter(
    (s) => s !== 'novo' && s !== 'fechado' && s !== 'arquivado'
  );
  const stalledLeads = uniqueLeads.filter((l) => {
    if (!intermediateStages.includes(l.status)) return false;
    const prefIso = extractDateIso(l.preferredDate);
    if (prefIso && prefIso >= todayIso) return false;
    if ((l.unreadCount ?? 0) > 0) return true;
    const lastMs =
      parseTimestampMs(l.lastMessageAt) ??
      parseTimestampMs(l.updatedAt) ??
      parseTimestampMs(l.createdAt);
    if (lastMs === null) return false;
    return now.getTime() - lastMs >= STALLED_THRESHOLD_MS;
  });
  const stalledCount = stalledLeads.length;
  const defaultStalledStage: LeadStatus = intermediateStages[0] ?? 'em_contato';
  const stalledStage = pickDominantStage(
    stalledLeads,
    intermediateStages,
    defaultStalledStage
  );
  const stalledStageLabel = getLeadStatusLabel(storeType, stalledStage);

  const actions: AssistantActionTarget[] = [];

  if (newUnhandledCount > 0) {
    actions.push({
      key: 'new_unhandled',
      count: newUnhandledCount,
      stage: newUnhandledStage,
      stageLabel: newUnhandledStageLabel,
      chipLabel: `${getStageShortLabel(storeType, newUnhandledStage)} (${newUnhandledCount})`,
    });
  }

  if (scheduledTodayCount > 0) {
    actions.push({
      key: 'scheduled_today',
      count: scheduledTodayCount,
      stage: scheduledTodayStage,
      stageLabel: scheduledTodayStageLabel,
      chipLabel: `Hoje: ${getStageShortLabel(storeType, scheduledTodayStage)} (${scheduledTodayCount})`,
    });
  }

  if (stalledCount > 0) {
    actions.push({
      key: 'stalled',
      count: stalledCount,
      stage: stalledStage,
      stageLabel: stalledStageLabel,
      chipLabel: `Parados: ${getStageShortLabel(storeType, stalledStage)} (${stalledCount})`,
    });
  }

  const totalActionable = newUnhandledCount + scheduledTodayCount + stalledCount;
  const allCaughtUp = totalActionable === 0;

  let headline: string;
  if (allCaughtUp) {
    headline = `Tudo em dia no funil de ${storeCfg.label}: ${nouns.allCaughtUpDetail}`;
  } else {
    const parts: string[] = [];
    if (newUnhandledCount > 0) {
      parts.push(
        `${newUnhandledCount} ${
          newUnhandledCount === 1 ? nouns.newSingular : nouns.newPlural
        } em ${newUnhandledStageLabel}`
      );
    }
    if (scheduledTodayCount > 0) {
      parts.push(
        `${scheduledTodayCount} ${
          scheduledTodayCount === 1 ? nouns.scheduledSingular : nouns.scheduledPlural
        } (${scheduledTodayStageLabel})`
      );
    }
    if (stalledCount > 0) {
      parts.push(
        `${stalledCount} ${
          stalledCount === 1 ? nouns.stalledSingular : nouns.stalledPlural
        } em ${stalledStageLabel}`
      );
    }

    if (parts.length === 1) {
      headline = `Você tem ${parts[0]}.`;
    } else if (parts.length === 2) {
      headline = `Você tem ${parts[0]} e ${parts[1]}.`;
    } else {
      headline = `Você tem ${parts[0]}, ${parts[1]} e ${parts[2]}.`;
    }
  }

  const primaryAction = actions[0] ?? null;
  const primaryStage: LeadStatus | '' = primaryAction ? primaryAction.stage : '';
  const primaryActionLabel = primaryAction
    ? `Abrir ${getStageShortLabel(storeType, primaryAction.stage)}`
    : 'Ver funil';

  return {
    storeType,
    storeLabel: storeCfg.label,
    newUnhandledCount,
    newUnhandledStage,
    newUnhandledStageLabel,
    scheduledTodayCount,
    scheduledTodayStage,
    scheduledTodayStageLabel,
    stalledCount,
    stalledStage,
    stalledStageLabel,
    totalActionable,
    allCaughtUp,
    primaryStage,
    primaryActionLabel,
    headline,
    actions,
  };
}
