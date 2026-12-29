import {
  Archive,
  Kanban,
  List,
  MessageSquare,
  Search,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { LeadDetailDrawer } from '../components/crm/LeadDetailDrawer';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { PaginationBar } from '../components/ui/PaginationBar';
import {
  formatAppointmentStatus,
  getLeadStatusLabel,
  getLeadStatusTone,
  getStoreConfig,
  normalizeStoreType,
} from '../config/storeModels';
import { useAuth } from '../context/AuthContext';
import { useViewport } from '../context/ViewportContext';
import { leadsApi } from '../services/api';
import type { Lead, LeadStatus, PaginationMeta } from '../types/api';
import { formatCurrency, formatIsoDateBr, formatRelativeTime } from '../utils/formatters';
import { usePullRefreshListener } from '../utils/pullRefresh';

interface CrmPageProps {
  initialLeadId?: string | null;
  onConsumeInitialLead?: () => void;
  initialStatus?: LeadStatus | '' | null;
  onConsumeInitialStatus?: () => void;
  onOpenLeadInMessages: (leadId: string) => void;
}

export function CrmPage({
  initialLeadId,
  onConsumeInitialLead,
  initialStatus,
  onConsumeInitialStatus,
  onOpenLeadInMessages,
}: CrmPageProps) {
  const { store, refreshStoreOverview } = useAuth();
  const { isMobileLayout } = useViewport();
  const storeType = normalizeStoreType(store?.type);
  const storeCfg = getStoreConfig(storeType);

  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [leads, setLeads] = useState<Lead[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>(initialStatus ?? '');
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(initialLeadId || null);
  const [draggingLeadId, setDraggingLeadId] = useState<string | null>(null);
  const [updatingLeadId, setUpdatingLeadId] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Lead | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Na visualização Kanban trazemos até 100 leads quando não há filtro específico,
  // e na Lista paginada usamos limit=20 conforme especificado.
  const limit = viewMode === 'kanban' ? 50 : 20;

  const fetchLeads = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await leadsApi.list({
        page,
        limit,
        status: statusFilter,
        q: query,
      });
      setLeads(res.items);
      setPagination(res.pagination);
    } catch (err) {
      setError(err);
    } finally {
      setIsLoading(false);
    }
  }, [page, limit, statusFilter, query]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  usePullRefreshListener(() => {
    fetchLeads();
  });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1);
      setQuery(searchInput.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (initialLeadId) {
      setSelectedLeadId(initialLeadId);
      onConsumeInitialLead?.();
    }
  }, [initialLeadId, onConsumeInitialLead]);

  useEffect(() => {
    if (initialStatus !== undefined && initialStatus !== null) {
      setPage(1);
      setStatusFilter(initialStatus);
      onConsumeInitialStatus?.();
    }
  }, [initialStatus, onConsumeInitialStatus]);

  async function handleMoveStage(leadId: string, nextStatus: LeadStatus) {
    setUpdatingLeadId(leadId);
    setError(null);
    const previous = leads;
    setLeads((curr) =>
      curr.map((l) => (l.id === leadId ? { ...l, status: nextStatus } : l))
    );
    try {
      await leadsApi.update(leadId, { status: nextStatus });
      refreshStoreOverview();
      if (statusFilter && statusFilter !== nextStatus) {
        fetchLeads();
      }
    } catch (err) {
      setLeads(previous);
      setError(err);
    } finally {
      setUpdatingLeadId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await leadsApi.remove(deleteTarget.id);
      if (selectedLeadId === deleteTarget.id) {
        setSelectedLeadId(null);
      }
      setDeleteTarget(null);
      await fetchLeads();
      refreshStoreOverview();
    } catch (err) {
      setError(err);
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  }

  const filterTabs: Array<{ value: string; label: string }> = [
    { value: '', label: 'Todos ativos' },
    ...storeCfg.funnelStages.map((s) => ({ value: s.status, label: s.shortLabel })),
    { value: 'arquivado', label: 'Arquivados' },
  ];

  const activeFilterTab = filterTabs.find((t) => t.value === statusFilter);

  const visibleStages = statusFilter
    ? storeCfg.funnelStages.filter((s) => s.status === statusFilter)
    : storeCfg.funnelStages;

  const activeLeadsForKanban =
    statusFilter === 'arquivado'
      ? leads
      : leads.filter((l) =>
          statusFilter ? l.status === statusFilter : l.status !== 'arquivado'
        );

  const displayedListLeads = statusFilter
    ? leads.filter((l) => l.status === statusFilter)
    : leads.filter((l) => l.status !== 'arquivado');

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white inline-flex items-center gap-2.5">
            <span className="h-8 w-8 rounded-lg brand-badge inline-flex items-center justify-center shrink-0" aria-hidden="true">
              <Kanban className="h-4 w-4" />
            </span>
            <span>CRM — Funil de {storeCfg.label}</span>
          </h1>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            Acompanhe cada cliente pelas etapas personalizadas do seu segmento.
          </p>
        </div>

        <div className="inline-flex items-center rounded-xl border border-slate-200/80 dark:border-slate-800 brand-card p-1">
          <button
            type="button"
            onClick={() => {
              setPage(1);
              setViewMode('kanban');
            }}
            className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs transition-all whitespace-nowrap ${
              viewMode === 'kanban'
                ? 'brand-btn font-semibold'
                : 'font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Kanban className="h-3.5 w-3.5" />
            <span>Funil</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setPage(1);
              setViewMode('list');
            }}
            className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs transition-all whitespace-nowrap ${
              viewMode === 'list'
                ? 'brand-btn font-semibold'
                : 'font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            <span>Lista</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card p-4 space-y-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Buscar por nome do cliente, e-mail, telefone ou anúncio..."
            className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 pl-10 pr-3.5 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 brand-focus focus:bg-white dark:focus:bg-slate-800"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {filterTabs.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value || 'all'}
                type="button"
                onClick={() => {
                  setPage(1);
                  setStatusFilter(tab.value);
                }}
                className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs transition-all whitespace-nowrap ${
                  active
                    ? 'brand-btn font-semibold'
                    : 'bg-slate-100 dark:bg-slate-800 font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {error !== null && <ErrorBanner error={error} onRetry={fetchLeads} />}

      {isLoading ? (
        <div
          className={`grid gap-4 ${
            isMobileLayout ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3 lg:grid-cols-4'
          }`}
        >
          {storeCfg.funnelStages.map((s) => (
            <div
              key={s.status}
              className="h-64 rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card p-4 animate-pulse space-y-3"
            >
              <div className="h-4 w-28 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-20 rounded-xl bg-slate-100 dark:bg-slate-800/60" />
              <div className="h-20 rounded-xl bg-slate-100 dark:bg-slate-800/60" />
            </div>
          ))}
        </div>
      ) : viewMode === 'kanban' && statusFilter !== 'arquivado' ? (
        /* Kanban View */
        <div className="overflow-x-auto pb-2">
          <div
            className={`grid gap-4 ${
              isMobileLayout || visibleStages.length <= 1
                ? 'grid-cols-1'
                : visibleStages.length === 4
                  ? 'grid-cols-1 md:grid-cols-2 xl:grid-cols-4 min-w-[320px]'
                  : 'grid-cols-1 md:grid-cols-3 min-w-[320px]'
            }`}
          >
            {visibleStages.map((stage) => {
              const stageLeads = activeLeadsForKanban.filter(
                (l) => l.status === stage.status
              );
              return (
                <div
                  key={stage.status}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (draggingLeadId) {
                      handleMoveStage(draggingLeadId, stage.status);
                      setDraggingLeadId(null);
                    }
                  }}
                  className="rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-stage-tile p-3.5 flex flex-col min-h-[260px]"
                >
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200/80 dark:border-slate-800">
                    <div className="min-w-0">
                      <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {stage.label}
                      </h2>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{stage.description}</p>
                    </div>
                    <span className="font-mono text-xs font-semibold brand-badge rounded-lg px-2 py-0.5 tabular-nums shrink-0">
                      {stageLeads.length}
                    </span>
                  </div>

                  <div className="mt-3 space-y-2.5 flex-1">
                    {stageLeads.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 px-3 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                        Nenhum lead nesta etapa
                      </div>
                    ) : (
                      stageLeads.map((lead) => {
                        const val =
                          lead.proposalValue ?? lead.estimatedValue ?? lead.value ?? lead.itemPrice ?? lead.item?.price;
                        const itemTitle = lead.itemTitle || lead.item?.title;
                        const contextSummary =
                          lead.preferredDate
                            ? `Agenda: ${formatIsoDateBr(lead.preferredDate)}${lead.preferredTime ? ` às ${lead.preferredTime}` : ''} · ${formatAppointmentStatus(lead.appointmentStatus)}`
                            : lead.orderType
                              ? `${lead.orderType === 'retirada' ? 'Retirada' : 'Entrega'}${lead.quantity ? ` · ${lead.quantity} un.` : ''}`
                              : lead.testDriveRequested
                                ? 'Test Drive solicitado'
                                : lead.visitType === 'agendar_visita'
                                  ? 'Visita presencial'
                                  : null;
                        return (
                          <div
                            key={lead.id}
                            draggable
                            onDragStart={() => setDraggingLeadId(lead.id)}
                            onDragEnd={() => setDraggingLeadId(null)}
                            className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 brand-hover-border transition-colors space-y-2.5"
                          >
                            <button
                              type="button"
                              onClick={() => setSelectedLeadId(lead.id)}
                              className="w-full text-left block"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                                  {lead.clientName}
                                </p>
                                {(lead.unreadCount ?? 0) > 0 && (
                                  <span className="inline-flex items-center rounded-md brand-badge px-1.5 py-0.5 text-[11px] font-semibold tabular-nums shrink-0">
                                    {lead.unreadCount} nova{(lead.unreadCount ?? 0) > 1 ? 's' : ''}
                                  </span>
                                )}
                              </div>

                              {itemTitle && (
                                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 truncate">
                                  {itemTitle}
                                </p>
                              )}

                              {contextSummary && (
                                <p className="mt-1 text-[11px] font-medium text-purple-700 dark:text-purple-400 truncate">
                                  {contextSummary}
                                </p>
                              )}

                              <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                                <span className="font-mono font-medium text-slate-800 dark:text-slate-200 tabular-nums">
                                  {val !== undefined && val !== null ? formatCurrency(val) : '—'}
                                </span>
                                <span className="tabular-nums">
                                  {formatRelativeTime(lead.createdAt)}
                                </span>
                              </div>
                            </button>

                            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                              <select
                                aria-label={`Mover ${lead.clientName} para estágio`}
                                disabled={updatingLeadId === lead.id}
                                value={lead.status}
                                onChange={(e) =>
                                  handleMoveStage(lead.id, e.target.value as LeadStatus)
                                }
                                className="min-h-[32px] max-w-[155px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 brand-focus"
                              >
                                {storeCfg.funnelStages.map((opt) => (
                                  <option key={opt.status} value={opt.status}>
                                    {opt.shortLabel}
                                  </option>
                                ))}
                                <option value="arquivado">Arquivar</option>
                              </select>

                              <button
                                type="button"
                                onClick={() => onOpenLeadInMessages(lead.id)}
                                aria-label={`Mensagens de ${lead.clientName}`}
                                className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-lg brand-badge hover:brightness-95 dark:hover:brightness-110 transition-all"
                              >
                                <MessageSquare className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* List View (also shown when filtering Arquivados) */
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card overflow-hidden">
          {statusFilter === 'arquivado' && (
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 px-4 py-3">
              <div className="flex items-center gap-2">
                <Archive className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                <span className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Leads Arquivados
                </span>
              </div>
              <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-0.5 tabular-nums">
                {displayedListLeads.length}
              </span>
            </div>
          )}

          {displayedListLeads.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <p className="font-display text-base font-semibold text-slate-900 dark:text-white">
                {statusFilter === 'arquivado'
                  ? 'Nenhum lead arquivado'
                  : activeFilterTab && statusFilter
                    ? `Nenhum lead em "${activeFilterTab.label}"`
                    : 'Nenhum lead encontrado'}
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Ajuste sua busca ou filtro de estágio para visualizar outros contatos.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {displayedListLeads.map((lead) => {
                const val =
                  lead.proposalValue ?? lead.estimatedValue ?? lead.value ?? lead.itemPrice ?? lead.item?.price;
                const itemTitle = lead.itemTitle || lead.item?.title;
                const tone = getLeadStatusTone(lead.status);
                return (
                  <li
                    key={lead.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedLeadId(lead.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                          {lead.clientName}
                        </span>
                        <span className={`text-xs font-medium ${tone.text}`}>
                          · {getLeadStatusLabel(storeType, lead.status)}
                        </span>
                        {(lead.unreadCount ?? 0) > 0 && (
                          <span className="inline-flex items-center rounded-md brand-badge px-1.5 py-0.5 text-[11px] font-semibold tabular-nums">
                            {lead.unreadCount} não lida{(lead.unreadCount ?? 0) > 1 ? 's' : ''}
                          </span>
                        )}
                        {lead.preferredDate && (
                          <span className="text-xs font-medium text-purple-700 dark:text-purple-400 tabular-nums">
                            · Agenda {formatIsoDateBr(lead.preferredDate)} ({formatAppointmentStatus(lead.appointmentStatus)})
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">
                        {itemTitle || 'Contato geral'}
                        {lead.clientPhone && (
                          <>
                            <span className="mx-1.5 text-slate-300 dark:text-slate-700" aria-hidden="true">
                              ·
                            </span>
                            <span className="font-mono">{lead.clientPhone}</span>
                          </>
                        )}
                        {val !== undefined && val !== null && (
                          <>
                            <span className="mx-1.5 text-slate-300 dark:text-slate-700" aria-hidden="true">
                              ·
                            </span>
                            <span className="font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                              {formatCurrency(val)}
                            </span>
                          </>
                        )}
                        <span className="mx-1.5 text-slate-300 dark:text-slate-700" aria-hidden="true">
                          ·
                        </span>
                        <span className="tabular-nums">{formatRelativeTime(lead.createdAt)}</span>
                      </p>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        aria-label={`Alterar estágio de ${lead.clientName}`}
                        disabled={updatingLeadId === lead.id}
                        value={lead.status}
                        onChange={(e) =>
                          handleMoveStage(lead.id, e.target.value as LeadStatus)
                        }
                        className="min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 brand-focus"
                      >
                        {storeCfg.funnelStages.map((opt) => (
                          <option key={opt.status} value={opt.status}>
                            {opt.label}
                          </option>
                        ))}
                        <option value="arquivado">Arquivado</option>
                      </select>

                      {lead.status !== 'arquivado' && (
                        <button
                          type="button"
                          onClick={() => handleMoveStage(lead.id, 'arquivado')}
                          aria-label={`Arquivar ${lead.clientName}`}
                          className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                        >
                          <Archive className="h-4 w-4" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onOpenLeadInMessages(lead.id)}
                        aria-label={`Conversar com ${lead.clientName}`}
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl brand-badge hover:brightness-95 dark:hover:brightness-110 transition-all"
                      >
                        <MessageSquare className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {displayedListLeads.length > 0 && (
            <div className="px-4 pb-4">
              <PaginationBar pagination={pagination} onPageChange={(p) => setPage(p)} />
            </div>
          )}
        </div>
      )}

      {viewMode === 'kanban' && pagination.totalPages > 1 && (
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card px-4 pb-4">
          <PaginationBar pagination={pagination} onPageChange={(p) => setPage(p)} />
        </div>
      )}

      <LeadDetailDrawer
        leadId={selectedLeadId}
        storeType={storeType}
        onClose={() => setSelectedLeadId(null)}
        onUpdated={() => {
          fetchLeads();
          refreshStoreOverview();
        }}
        onRequestDelete={(lead) => setDeleteTarget(lead)}
        onOpenMessages={(id) => {
          setSelectedLeadId(null);
          onOpenLeadInMessages(id);
        }}
      />

      <ConfirmModal
        open={deleteTarget !== null}
        title="Excluir lead"
        description={`Tem certeza que deseja excluir o lead "${deleteTarget?.clientName || ''}" e todo o seu histórico? Esta ação não pode ser desfeita.`}
        confirmLabel="Excluir lead"
        destructive
        isLoading={isDeleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
