import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  ExternalLink,
  EyeOff,
  Globe,
  Kanban,
  MessageSquare,
  Package,
  RefreshCw,
  Share2,
  Settings,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AssistantStrip } from '../components/dashboard/AssistantStrip';
import type { AppTab } from '../components/layout/AppShell';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import {
  formatAppointmentStatus,
  getLeadStatusLabel,
  getStoreConfig,
} from '../config/storeModels';
import { useAuth } from '../context/AuthContext';
import { useViewport } from '../context/ViewportContext';
import { clearApiCache, dashboardApi, leadsApi } from '../services/api';
import type { DashboardResponse, Lead, LeadStatus } from '../types/api';
import { buildAssistantSummary } from '../utils/assistantSummary';
import {
  formatCurrency,
  formatInteger,
  formatIsoDateBr,
  formatRelativeTime,
  getPublicStoreUrl,
} from '../utils/formatters';
import { usePullRefreshListener } from '../utils/pullRefresh';

interface DashboardPageProps {
  onNavigateTab: (tab: AppTab) => void;
  onOpenCrmStage: (stage: LeadStatus | '') => void;
  onOpenLeadInCrm: (leadId: string) => void;
  onOpenLeadInMessages: (leadId: string) => void;
}

export function DashboardPage({
  onNavigateTab,
  onOpenCrmStage,
  onOpenLeadInCrm,
  onOpenLeadInMessages,
}: DashboardPageProps) {
  const { user, store, dashboardData, setDashboardData, mergeStore, setUnreadMessages } = useAuth();
  const { isMobileLayout } = useViewport();
  const [data, setData] = useState<DashboardResponse | null>(() => dashboardData);
  const [crmLeads, setCrmLeads] = useState<Lead[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(() => !dashboardData);
  const [error, setError] = useState<unknown>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    if (dashboardData) {
      setData(dashboardData);
      setIsLoading(false);
    }
  }, [dashboardData]);

  const fetchCrmLeadsForAssistant = useCallback(async () => {
    try {
      const leadsRes = await leadsApi.list({ page: 1, limit: 50, status: '' });
      setCrmLeads(leadsRes.items);
    } catch {
      // Fallback silencioso para recentLeads do dashboard caso /api/leads falhe
    }
  }, []);

  const fetchDashboard = useCallback(
    async (force = false) => {
      setIsLoading(true);
      setError(null);
      if (force) {
        clearApiCache();
      }
      try {
        const [dashResult, leadsResult] = await Promise.allSettled([
          dashboardApi.get(force),
          leadsApi.list({ page: 1, limit: 50, status: '' }),
        ]);

        if (dashResult.status === 'fulfilled') {
          const res = dashResult.value;
          setData(res);
          setDashboardData(res);
          if (res.store) mergeStore(res.store);
          if (res.crmStats) setUnreadMessages(res.crmStats.unreadMessages ?? 0);
        } else {
          setError(dashResult.reason);
        }

        if (leadsResult.status === 'fulfilled') {
          setCrmLeads(leadsResult.value.items);
        }
      } catch (err) {
        setError(err);
      } finally {
        setIsLoading(false);
      }
    },
    [setDashboardData, mergeStore, setUnreadMessages]
  );

  useEffect(() => {
    if (!dashboardData) {
      fetchDashboard(false);
    } else {
      void fetchCrmLeadsForAssistant();
    }
  }, [dashboardData, fetchDashboard, fetchCrmLeadsForAssistant]);

  usePullRefreshListener(() => {
    fetchDashboard(true);
  });

  const effectiveStore = store || data?.store;
  const storeCfg = getStoreConfig(effectiveStore?.type);
  const publicUrl = getPublicStoreUrl(effectiveStore?.slug || data?.store?.slug);

  const assistantSummary = useMemo(
    () =>
      buildAssistantSummary({
        storeType: effectiveStore?.type,
        crmStats: data?.crmStats,
        leads: crmLeads.length > 0 ? crmLeads : data?.recentLeads,
      }),
    [effectiveStore?.type, data?.crmStats, data?.recentLeads, crmLeads]
  );

  async function handleCopyPublicUrl() {
    if (!publicUrl) return;
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2200);
    } catch {
      // Fallback para ambientes restritos
    }
  }

  const whatsappShareHref = publicUrl
    ? `https://wa.me/?text=${encodeURIComponent(
        `Confira nosso catálogo online (${effectiveStore?.name || 'Nossa Loja'}): ${publicUrl}`
      )}`
    : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white truncate">
            {effectiveStore?.name || 'Resumo da Loja'}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center rounded-md brand-badge px-2 py-0.5 text-xs font-semibold">
              Modelo: {storeCfg.label}
            </span>
            {effectiveStore && (
              <>
                <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                  {effectiveStore.isPublished ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      <span className="text-emerald-700 dark:text-emerald-400">Vitrine publicada</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                      <span className="text-amber-700 dark:text-amber-400">Vitrine em rascunho</span>
                    </>
                  )}
                </span>
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => fetchDashboard(true)}
          disabled={isLoading}
          className="min-h-[42px] inline-flex items-center gap-2 rounded-xl border border-slate-200/80 dark:border-slate-800 brand-card px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:brightness-95 dark:hover:brightness-110 transition-all whitespace-nowrap shrink-0 disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 brand-text ${isLoading ? 'animate-spin' : ''}`} />
          <span>Atualizar</span>
        </button>
      </div>

      {/* Assistente do Lojista */}
      <AssistantStrip
        storeId={effectiveStore?.id || user?.storeId || null}
        storeName={effectiveStore?.name}
        summary={assistantSummary}
        isLoading={isLoading}
        hasData={Boolean(data)}
        onOpenCrmStage={onOpenCrmStage}
      />

      {/* Link da Vitrine para o Cliente */}
      <section
        aria-label="Link público da vitrine"
        className="overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card-strong"
      >
        <div className="h-1 w-full brand-strip" aria-hidden="true" />
        <div className="p-4 sm:p-5">
          <div
            className={`flex flex-col gap-3.5 ${
              isMobileLayout ? '' : 'lg:flex-row lg:items-center lg:justify-between lg:gap-4'
            }`}
          >
            <div className="flex items-start gap-3 min-w-0 flex-1">
              <div className="h-10 w-10 rounded-xl brand-badge flex items-center justify-center shrink-0">
                <Globe className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold leading-snug text-slate-900 dark:text-white line-clamp-2">
                  Link do seu catálogo para clientes
                </p>
                {publicUrl ? (
                  <p className="mt-1 font-mono text-xs sm:text-sm brand-text truncate">
                    {publicUrl}
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-snug">
                    Configure ou confira o endereço público da loja na aba Minha Loja.
                  </p>
                )}
              </div>
            </div>

            {publicUrl ? (
              <div
                className={
                  isMobileLayout
                    ? 'grid grid-cols-2 gap-2 w-full'
                    : 'flex flex-wrap items-center gap-2 shrink-0'
                }
              >
                <button
                  type="button"
                  onClick={handleCopyPublicUrl}
                  className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap ${
                    isMobileLayout ? 'w-full' : ''
                  }`}
                >
                  {copiedUrl ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span className="text-emerald-700 dark:text-emerald-400">Link copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
                      <span>Copiar link</span>
                    </>
                  )}
                </button>

                {whatsappShareHref && (
                  <a
                    href={whatsappShareHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-2 text-xs font-medium text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors whitespace-nowrap ${
                      isMobileLayout ? 'w-full' : ''
                    }`}
                  >
                    <Share2 className="h-3.5 w-3.5 shrink-0" />
                    <span>Enviar</span>
                  </a>
                )}

                <a
                  href={publicUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl brand-btn px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
                    isMobileLayout ? 'col-span-2 w-full' : ''
                  }`}
                >
                  <span>Abrir site</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </a>
              </div>
            ) : (
              <div className={isMobileLayout ? 'w-full' : 'shrink-0'}>
                <button
                  type="button"
                  onClick={() => onNavigateTab('loja')}
                  className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl brand-btn px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
                    isMobileLayout ? 'w-full' : ''
                  }`}
                >
                  <Settings className="h-3.5 w-3.5 shrink-0" />
                  <span>Configurar Minha Loja</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {error !== null && <ErrorBanner error={error} onRetry={() => fetchDashboard(true)} />}

      {/* Loading skeleton */}
      {isLoading && !data && (
        <div className="space-y-6" aria-busy="true" aria-label="Carregando indicadores">
          <div className="grid grid-cols-3 gap-3">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="h-24 rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card p-4 animate-pulse"
              >
                <div className="h-3 w-16 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="mt-3 h-7 w-12 rounded bg-slate-200 dark:bg-slate-800" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-28 rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card p-5 animate-pulse"
              >
                <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="mt-4 h-7 w-24 rounded bg-slate-200 dark:bg-slate-800" />
              </div>
            ))}
          </div>
        </div>
      )}

      {data && (
        <>
          {/* Anúncios Stats */}
          <section aria-labelledby="section-anuncios-title" className="space-y-3">
            <div className="flex items-center justify-between gap-4">
              <h2
                id="section-anuncios-title"
                className="font-display text-base font-semibold text-slate-900 dark:text-white inline-flex items-center gap-2"
              >
                <span className="h-7 w-7 rounded-lg brand-badge inline-flex items-center justify-center shrink-0" aria-hidden="true">
                  <Package className="h-4 w-4" />
                </span>
                <span>Anúncios ({storeCfg.catalogLabel})</span>
              </h2>
              <button
                type="button"
                onClick={() => onNavigateTab('anuncios')}
                className="min-h-[36px] inline-flex items-center gap-1 text-sm font-semibold brand-text hover:opacity-80 transition-opacity whitespace-nowrap shrink-0"
              >
                <span>Gerenciar catálogo</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div
              className={`grid gap-2.5 ${
                isMobileLayout ? 'grid-cols-3' : 'grid-cols-1 sm:grid-cols-3 gap-4'
              }`}
            >
              <div className={`rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card ${isMobileLayout ? 'p-3.5' : 'p-5'}`}>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total</p>
                <p className="mt-1.5 font-mono text-xl sm:text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
                  {formatInteger(data.itemsStats?.total)}
                </p>
                {!isMobileLayout && (
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Itens cadastrados na loja</p>
                )}
              </div>

              <div className={`rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card ${isMobileLayout ? 'p-3.5' : 'p-5'}`}>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Ativos</p>
                <p className="mt-1.5 font-mono text-xl sm:text-2xl font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {formatInteger(data.itemsStats?.active)}
                </p>
                {!isMobileLayout && (
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Visíveis na vitrine 3Fácil</p>
                )}
              </div>

              <div className={`rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card ${isMobileLayout ? 'p-3.5' : 'p-5'}`}>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Destaques</p>
                <p className="mt-1.5 font-mono text-xl sm:text-2xl font-semibold brand-text tabular-nums">
                  {formatInteger(data.itemsStats?.featured)}
                </p>
                {!isMobileLayout && (
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Priorizados nas buscas</p>
                )}
              </div>
            </div>
          </section>

          {/* CRM & Mensagens Stats */}
          <section aria-labelledby="section-crm-title" className="space-y-3">
            <div className="flex items-center justify-between gap-4">
              <h2
                id="section-crm-title"
                className="font-display text-base font-semibold text-slate-900 dark:text-white inline-flex items-center gap-2"
              >
                <span className="h-7 w-7 rounded-lg brand-badge inline-flex items-center justify-center shrink-0" aria-hidden="true">
                  <MessageSquare className="h-4 w-4" />
                </span>
                <span>CRM e Mensagens</span>
              </h2>
              <button
                type="button"
                onClick={() => onNavigateTab('mensagens')}
                className="min-h-[36px] inline-flex items-center gap-1 text-sm font-semibold brand-text hover:opacity-80 transition-opacity whitespace-nowrap shrink-0"
              >
                <span>Abrir mensagens</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div
              className={`grid grid-cols-2 gap-3 ${
                isMobileLayout ? '' : 'lg:grid-cols-4 gap-4'
              }`}
            >
              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card p-4 sm:p-5">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total de leads</p>
                <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
                  {formatInteger(data.crmStats?.total)}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Contatos no funil</p>
              </div>

              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card p-4 sm:p-5">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Valor em pipeline</p>
                <p className="mt-2 font-mono text-xl sm:text-2xl font-semibold text-slate-900 dark:text-white tabular-nums truncate">
                  {formatCurrency(data.crmStats?.pipelineValue)}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Volume estimado ativo</p>
              </div>

              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card p-4 sm:p-5">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Leads não lidos</p>
                <p className="mt-2 font-mono text-2xl font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                  {formatInteger(data.crmStats?.unreadLeads)}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Aguardando atendimento</p>
              </div>

              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card p-4 sm:p-5">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Mensagens não lidas</p>
                <p className="mt-2 font-mono text-2xl font-semibold brand-text tabular-nums">
                  {formatInteger(data.crmStats?.unreadMessages)}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Conversas pendentes</p>
              </div>
            </div>

            {/* Pipeline por estágio */}
            {data.crmStats?.byStatus && (
              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card p-5">
                <div className="flex items-center justify-between gap-4 mb-4">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Distribuição por estágio ({storeCfg.label})
                  </h3>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('crm')}
                    className="text-xs font-semibold brand-text hover:opacity-80 transition-opacity whitespace-nowrap shrink-0"
                  >
                    Ver funil
                  </button>
                </div>

                <div
                  className={`grid grid-cols-2 gap-3 ${
                    isMobileLayout ? '' : 'sm:grid-cols-3 lg:grid-cols-5'
                  }`}
                >
                  {[
                    ...storeCfg.funnelStages,
                    {
                      status: 'arquivado' as const,
                      label: 'Arquivados',
                      shortLabel: 'Arquivados',
                      description: 'Leads encerrados',
                    },
                  ].map((stage) => {
                    const count = data.crmStats.byStatus[stage.status] ?? 0;
                    return (
                      <button
                        key={stage.status}
                        type="button"
                        onClick={() => onNavigateTab('crm')}
                        className="text-left rounded-xl brand-stage-tile px-3.5 py-3 border border-slate-200/60 dark:border-slate-800 hover:brightness-95 dark:hover:brightness-110 transition-all"
                      >
                        <p className="text-xs text-slate-600 dark:text-slate-400 truncate">{stage.label}</p>
                        <p className="mt-1 font-mono text-lg font-semibold text-slate-900 dark:text-white tabular-nums">
                          {formatInteger(count)}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* Leads recentes — sem botões duplicados por linha */}
          <section
            aria-labelledby="section-recent-leads"
            className="rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card"
          >
            <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200/70 dark:border-slate-800">
              <div>
                <h2
                  id="section-recent-leads"
                  className="font-display text-base font-semibold text-slate-900 dark:text-white inline-flex items-center gap-2"
                >
                  <span className="h-7 w-7 rounded-lg brand-badge inline-flex items-center justify-center shrink-0" aria-hidden="true">
                    <Kanban className="h-4 w-4" />
                  </span>
                  <span>Leads recentes</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Toque em um contato para ver os detalhes no CRM
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('crm')}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 dark:border-slate-700 brand-badge px-3 py-1.5 text-xs font-semibold hover:brightness-95 dark:hover:brightness-110 transition-all whitespace-nowrap shrink-0"
              >
                <Kanban className="h-3.5 w-3.5" />
                <span>Abrir CRM</span>
              </button>
            </div>

            {!data.recentLeads || data.recentLeads.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <Package className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                  Nenhum lead recente ainda
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Quando clientes entrarem em contato pelos seus anúncios, eles aparecerão aqui.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.recentLeads.map((lead) => {
                  const itemTitle = lead.itemTitle || lead.item?.title;
                  const leadValue =
                    lead.proposalValue ?? lead.estimatedValue ?? lead.value ?? lead.item?.price;
                  const stageLabel = getLeadStatusLabel(effectiveStore?.type, lead.status);
                  return (
                    <li
                      key={lead.id}
                      className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenLeadInCrm(lead.id)}
                        className="min-w-0 flex-1 text-left group"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium text-sm text-slate-900 dark:text-white brand-group-hover-text truncate transition-colors">
                            {lead.clientName}
                          </span>
                          {(lead.unreadCount ?? 0) > 0 && (
                            <span className="inline-flex items-center rounded-md brand-badge px-1.5 py-0.5 text-[11px] font-semibold tabular-nums">
                              {lead.unreadCount} não lida{(lead.unreadCount ?? 0) > 1 ? 's' : ''}
                            </span>
                          )}
                          {lead.preferredDate && (
                            <span className="text-[11px] font-medium text-purple-700 dark:text-purple-400 tabular-nums">
                              · Agenda: {formatIsoDateBr(lead.preferredDate)}
                              {lead.appointmentStatus
                                ? ` (${formatAppointmentStatus(lead.appointmentStatus)})`
                                : ''}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">
                          {stageLabel}
                          {itemTitle && (
                            <>
                              <span className="mx-1.5 text-slate-300 dark:text-slate-700" aria-hidden="true">
                                ·
                              </span>
                              <span>{itemTitle}</span>
                            </>
                          )}
                          {leadValue !== undefined && leadValue !== null && (
                            <>
                              <span className="mx-1.5 text-slate-300 dark:text-slate-700" aria-hidden="true">
                                ·
                              </span>
                              <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                                {formatCurrency(leadValue)}
                              </span>
                            </>
                          )}
                          {lead.createdAt && (
                            <>
                              <span className="mx-1.5 text-slate-300 dark:text-slate-700" aria-hidden="true">
                                ·
                              </span>
                              <span className="tabular-nums">
                                {formatRelativeTime(lead.createdAt)}
                              </span>
                            </>
                          )}
                        </p>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onOpenLeadInMessages(lead.id)}
                          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
                        >
                          <MessageSquare className="h-3.5 w-3.5 brand-text" />
                          <span>Responder</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenLeadInCrm(lead.id)}
                          aria-label={`Abrir ${lead.clientName} no CRM`}
                          className="min-h-[38px] min-w-[34px] inline-flex items-center justify-center rounded-xl text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
