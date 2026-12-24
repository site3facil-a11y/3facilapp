import {
  Edit3,
  Eye,
  Loader2,
  PackagePlus,
  Pause,
  Play,
  Search,
  Share2,
  Star,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ItemDetailModal } from '../components/anuncios/ItemDetailModal';
import { ItemFormDrawer } from '../components/anuncios/ItemFormDrawer';
import { ItemShareModal } from '../components/anuncios/ItemShareModal';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { MediaThumbnail } from '../components/ui/MediaThumbnail';
import { PaginationBar } from '../components/ui/PaginationBar';
import {
  getItemSummarySpecs,
  getStoreConfig,
  normalizeStoreType,
  pickItemField,
} from '../config/storeModels';
import { useAuth } from '../context/AuthContext';
import { itemsApi } from '../services/api';
import type { CatalogItem, PaginationMeta } from '../types/api';
import { formatCurrency, getPublicItemUrl } from '../utils/formatters';
import { usePullRefreshListener } from '../utils/pullRefresh';

export function AnunciosPage() {
  const { store, refreshStoreOverview } = useAuth();
  const storeType = normalizeStoreType(store?.type);
  const storeCfg = getStoreConfig(storeType);

  const [items, setItems] = useState<CatalogItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [featuredOnly, setFeaturedOnly] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [viewingItemId, setViewingItemId] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<CatalogItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [sharingItem, setSharingItem] = useState<CatalogItem | null>(null);

  const fetchItems = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await itemsApi.list({
        page,
        limit: 20,
        q: query,
        status: statusFilter,
        featured: featuredOnly ? 'true' : '',
      });
      setItems(res.items);
      setPagination(res.pagination);
    } catch (err) {
      setError(err);
    } finally {
      setIsLoading(false);
    }
  }, [page, query, statusFilter, featuredOnly]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  usePullRefreshListener(() => {
    fetchItems();
  });

  // Debounce search
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1);
      setQuery(searchInput.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await itemsApi.remove(deleteTarget.id);
      setDeleteTarget(null);
      if (viewingItemId === deleteTarget.id) {
        setViewingItemId(null);
      }
      await fetchItems();
      refreshStoreOverview();
    } catch (err) {
      setError(err);
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleToggleStatus(item: CatalogItem) {
    const isCurrentlyActive = item.status === 'ativo' || item.status === 'disponivel';
    const nextStatus = isCurrentlyActive ? 'pausado' : 'ativo';
    setBusyItemId(item.id);
    setError(null);
    try {
      await itemsApi.update(item.id, { status: nextStatus });
      setItems((prev) =>
        prev.map((row) => (row.id === item.id ? { ...row, status: nextStatus } : row))
      );
      refreshStoreOverview();
    } catch (err) {
      setError(err);
    } finally {
      setBusyItemId(null);
    }
  }

  async function handleToggleFeatured(item: CatalogItem) {
    const nextFeatured = !item.featured;
    setBusyItemId(item.id);
    setError(null);
    try {
      await itemsApi.update(item.id, { featured: nextFeatured });
      setItems((prev) =>
        prev.map((row) => (row.id === item.id ? { ...row, featured: nextFeatured } : row))
      );
      refreshStoreOverview();
    } catch (err) {
      setError(err);
    } finally {
      setBusyItemId(null);
    }
  }

  function getItemPriceText(item: CatalogItem): string {
    if (
      storeType === 'servico' &&
      pickItemField<string>(item, ['priceType', 'tipoPreco']) === 'sob_consulta'
    ) {
      return 'Sob consulta';
    }
    return item.price !== undefined && item.price !== null
      ? formatCurrency(item.price)
      : 'Sob consulta';
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Anúncios ({storeCfg.catalogLabel})
          </h1>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            Cadastre, edite e gerencie fotos dos itens publicados na sua vitrine 3Fácil.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingItemId(null);
            setDrawerOpen(true);
          }}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors shadow-sm shadow-blue-600/20 whitespace-nowrap shrink-0"
        >
          <PackagePlus className="h-4 w-4" />
          <span>{storeCfg.newItemLabel}</span>
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Buscar por título, marca, modelo ou bairro..."
              className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 pl-10 pr-3.5 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-600 dark:focus:border-blue-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setPage(1);
              setFeaturedOnly((prev) => !prev);
            }}
            className={`min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              featuredOnly
                ? 'border-blue-600 dark:border-blue-500 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            <Star className={`h-4 w-4 ${featuredOnly ? 'fill-blue-600 text-blue-600 dark:fill-blue-400 dark:text-blue-400' : ''}`} />
            <span>Apenas destaques</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {[
            { value: '', label: 'Todos' },
            { value: 'ativo', label: 'Ativos' },
            { value: 'disponivel', label: 'Disponíveis' },
            { value: 'reservado', label: 'Reservados' },
            { value: 'pausado', label: 'Pausados' },
            { value: 'vendido', label: 'Vendidos' },
            { value: 'rascunho', label: 'Rascunhos' },
          ].map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value || 'all'}
                type="button"
                onClick={() => {
                  setPage(1);
                  setStatusFilter(tab.value);
                }}
                className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {error !== null && <ErrorBanner error={error} onRetry={fetchItems} />}

      {/* List */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        {isLoading ? (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="flex items-center gap-4 p-4 animate-pulse">
                <div className="h-16 w-20 rounded-xl bg-slate-200 dark:bg-slate-800 shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-48 rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-3 w-32 rounded bg-slate-200 dark:bg-slate-800" />
                </div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Nenhum anúncio encontrado
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {query || statusFilter || featuredOnly
                ? 'Tente ajustar os filtros de busca para ver outros itens.'
                : `Comece cadastrando o primeiro item em ${storeCfg.catalogLabel.toLowerCase()}.`}
            </p>
            {!query && !statusFilter && !featuredOnly && (
              <button
                type="button"
                onClick={() => {
                  setEditingItemId(null);
                  setDrawerOpen(true);
                }}
                className="mt-4 min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                <PackagePlus className="h-4 w-4" />
                <span>{storeCfg.newItemLabel}</span>
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {items.map((item) => {
              const specs = getItemSummarySpecs(item, storeType);
              return (
                <li
                  key={item.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => setViewingItemId(item.id)}
                    className="flex items-start sm:items-center gap-4 min-w-0 text-left flex-1"
                  >
                    <MediaThumbnail
                      src={item.images?.[0]}
                      alt={item.title}
                      storeType={storeType}
                      className="h-18 w-24 sm:h-16 sm:w-20"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-sm sm:text-base text-slate-900 dark:text-white truncate">
                        {item.title}
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">
                        <span
                          className={`font-medium ${
                            item.status === 'ativo' || item.status === 'disponivel'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : item.status === 'vendido' || item.status === 'alugado'
                                ? 'text-slate-700 dark:text-slate-300'
                                : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {item.status}
                        </span>
                        {item.featured && (
                          <>
                            <span className="mx-1.5 text-slate-300 dark:text-slate-700" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-blue-600 dark:text-blue-400 font-medium">Destaque</span>
                          </>
                        )}
                        {specs.map((spec, idx) => (
                          <span key={idx}>
                            <span className="mx-1.5 text-slate-300 dark:text-slate-700" aria-hidden="true">
                              ·
                            </span>
                            {spec}
                          </span>
                        ))}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800">
                    <span className="font-mono text-sm sm:text-base font-semibold text-slate-900 dark:text-white tabular-nums">
                      {item.price !== undefined && item.price !== null
                        ? formatCurrency(item.price)
                        : 'Sob consulta'}
                    </span>

                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSharingItem(item)}
                        title="Post para WhatsApp"
                        aria-label={`Post para WhatsApp: ${item.title}`}
                        className="min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors whitespace-nowrap"
                      >
                        <Share2 className="h-3.5 w-3.5 shrink-0" />
                        <span>Post para WhatsApp</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyItemId === item.id}
                        onClick={() => handleToggleFeatured(item)}
                        title={item.featured ? 'Remover destaque' : 'Destacar anúncio'}
                        aria-label={item.featured ? `Remover destaque de ${item.title}` : `Destacar ${item.title}`}
                        className={`min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border transition-colors disabled:opacity-50 ${
                          item.featured
                            ? 'border-blue-300 dark:border-blue-700 bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-400 dark:text-slate-500 hover:text-blue-600 dark:hover:text-blue-400'
                        }`}
                      >
                        <Star className={`h-4 w-4 ${item.featured ? 'fill-current' : ''}`} />
                      </button>
                      <button
                        type="button"
                        disabled={busyItemId === item.id}
                        onClick={() => handleToggleStatus(item)}
                        title={
                          item.status === 'ativo' || item.status === 'disponivel'
                            ? 'Pausar anúncio'
                            : 'Ativar anúncio'
                        }
                        aria-label={
                          item.status === 'ativo' || item.status === 'disponivel'
                            ? `Pausar ${item.title}`
                            : `Ativar ${item.title}`
                        }
                        className={`min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border transition-colors disabled:opacity-50 ${
                          item.status === 'ativo' || item.status === 'disponivel'
                            ? 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 hover:bg-amber-100'
                            : 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100'
                        }`}
                      >
                        {busyItemId === item.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : item.status === 'ativo' || item.status === 'disponivel' ? (
                          <Pause className="h-4 w-4" />
                        ) : (
                          <Play className="h-4 w-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewingItemId(item.id)}
                        aria-label={`Visualizar ${item.title}`}
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingItemId(item.id);
                          setDrawerOpen(true);
                        }}
                        aria-label={`Editar ${item.title}`}
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        aria-label={`Excluir ${item.title}`}
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {!isLoading && items.length > 0 && (
          <div className="px-4 pb-4">
            <PaginationBar pagination={pagination} onPageChange={(p) => setPage(p)} />
          </div>
        )}
      </div>

      {/* Modals & Drawers */}
      <ItemFormDrawer
        open={drawerOpen}
        storeType={storeType}
        editingItemId={editingItemId}
        onClose={() => setDrawerOpen(false)}
        onSaved={() => {
          setDrawerOpen(false);
          fetchItems();
          refreshStoreOverview();
        }}
      />

      <ItemDetailModal
        itemId={viewingItemId}
        storeType={storeType}
        onClose={() => setViewingItemId(null)}
        onEdit={(id) => {
          setViewingItemId(null);
          setEditingItemId(id);
          setDrawerOpen(true);
        }}
        onDelete={(item) => setDeleteTarget(item)}
      />

      <ConfirmModal
        open={deleteTarget !== null}
        title="Excluir anúncio"
        description={`Tem certeza que deseja excluir "${deleteTarget?.title || ''}"? Esta ação remove o anúncio permanentemente da loja.`}
        confirmLabel="Excluir anúncio"
        destructive
        isLoading={isDeleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      {sharingItem && (
        <ItemShareModal
          open={true}
          item={sharingItem}
          store={store}
          storeType={storeType}
          priceText={getItemPriceText(sharingItem)}
          itemUrl={getPublicItemUrl(store?.slug, sharingItem.id) || 'https://www.3facil.com'}
          onClose={() => setSharingItem(null)}
        />
      )}
    </div>
  );
}
