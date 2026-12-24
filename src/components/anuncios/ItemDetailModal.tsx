import { Check, Copy, Edit3, ExternalLink, Loader2, Share2, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { pickItemField } from '../../config/storeModels';
import { useAuth } from '../../context/AuthContext';
import { itemsApi } from '../../services/api';
import type { CatalogItem, StoreType } from '../../types/api';
import {
  formatCurrency,
  formatDateTime,
  getPublicItemUrl,
  resolveMediaUrl,
} from '../../utils/formatters';
import { useBackHandler } from '../../utils/androidBackStack';
import { ErrorBanner } from '../ui/ErrorBanner';
import { ItemShareModal } from './ItemShareModal';

interface ItemDetailModalProps {
  itemId: string | null;
  storeType: StoreType;
  onClose: () => void;
  onEdit: (id: string) => void;
  onDelete: (item: CatalogItem) => void;
}

export function ItemDetailModal({
  itemId,
  storeType,
  onClose,
  onEdit,
  onDelete,
}: ItemDetailModalProps) {
  const { store } = useAuth();
  const [item, setItem] = useState<CatalogItem | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);

  useEffect(() => {
    if (!itemId) return;
    let active = true;
    setIsLoading(true);
    setError(null);
    setActiveImgIdx(0);
    setCopiedLink(false);
    setIsShareOpen(false);

    itemsApi
      .get(itemId)
      .then((res) => {
        if (active) setItem(res);
      })
      .catch((err) => {
        if (active) setError(err);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [itemId]);

  useBackHandler(Boolean(itemId) && !isShareOpen, onClose);

  if (!itemId) return null;

  const publicItemUrl = item ? getPublicItemUrl(store?.slug, item.id) : null;
  const priceText = item
    ? storeType === 'servico' &&
      pickItemField<string>(item, ['priceType', 'tipoPreco']) === 'sob_consulta'
      ? 'Sob consulta'
      : item.price !== undefined && item.price !== null
        ? formatCurrency(item.price)
        : 'Sob consulta'
    : 'Sob consulta';

  async function handleCopyItemLink() {
    if (!publicItemUrl) return;
    try {
      await navigator.clipboard.writeText(publicItemUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore
    }
  }

  function buildSpecs(current: CatalogItem): Array<{ label: string; value: string }> {
    const rows: Array<{ label: string; value: string }> = [];
    const add = (label: string, val: unknown) => {
      if (val !== undefined && val !== null && val !== '') {
        rows.push({ label, value: String(val) });
      }
    };

    if (storeType === 'veiculo') {
      add('Marca', pickItemField(current, ['brand', 'marca']));
      add('Modelo', pickItemField(current, ['model', 'modelo']));
      add('Versão', pickItemField(current, ['version', 'versao']));
      const yF = pickItemField(current, ['yearFab', 'yearFabrication', 'anoFabricacao']);
      const yM = pickItemField(current, ['yearModel', 'anoModelo']);
      if (yF || yM) add('Ano', [yF, yM].filter(Boolean).join('/'));
      const km = pickItemField(current, ['mileage', 'km']);
      if (km !== undefined) add('Quilometragem', `${Number(km).toLocaleString('pt-BR')} km`);
      add('Câmbio', pickItemField(current, ['transmission', 'cambio']));
      add('Combustível', pickItemField(current, ['fuel', 'combustivel']));
      add('Cor', pickItemField(current, ['color', 'cor']));
      add('Portas', pickItemField(current, ['doors', 'portas']));
      add('Final da placa', pickItemField(current, ['plateEnd', 'finalPlaca']));
      const fipe = pickItemField(current, ['fipePrice', 'fipe']);
      if (fipe !== undefined) add('Tabela FIPE', formatCurrency(fipe as number | string));
      if (pickItemField<boolean>(current, ['uniqueOwner'])) add('Procedência', 'Único dono');
      if (pickItemField<boolean>(current, ['inspectionsDone'])) add('Revisões', 'Em dia');
      if (pickItemField<boolean>(current, ['warranty'])) add('Garantia', 'Sim');
      const acc = pickItemField<unknown>(current, ['accessories', 'opcionais']);
      if (Array.isArray(acc) && acc.length > 0) add('Opcionais', acc.join(', '));
    } else if (storeType === 'imovel') {
      add('Tipo', pickItemField(current, ['propertyType', 'tipoImovel', 'tipo']));
      add('Finalidade', pickItemField(current, ['transactionType', 'purpose', 'finalidade']));
      const area = pickItemField(current, ['areaUtil', 'area']);
      if (area !== undefined) add('Área útil', `${area} m²`);
      add('Quartos', pickItemField(current, ['bedrooms', 'quartos']));
      add('Suítes', pickItemField(current, ['suites']));
      add('Banheiros', pickItemField(current, ['bathrooms', 'banheiros']));
      add('Vagas', pickItemField(current, ['garageSpots', 'parkingSpaces', 'vagas']));
      add('Endereço', pickItemField(current, ['address', 'endereco']));
      add('Bairro', pickItemField(current, ['neighborhood', 'bairro']));
      const city = pickItemField(current, ['city', 'cidade']);
      const uf = pickItemField(current, ['state', 'uf']);
      if (city || uf) add('Localização', [city, uf].filter(Boolean).join(' - '));
      const condo = pickItemField(current, ['condoFee', 'condominio']);
      if (condo !== undefined) add('Condomínio', formatCurrency(condo as number | string));
      const iptu = pickItemField(current, ['iptu']);
      if (iptu !== undefined) add('IPTU', formatCurrency(iptu as number | string));
      const am = pickItemField<unknown>(current, ['amenities', 'comodidades']);
      if (Array.isArray(am) && am.length > 0) add('Comodidades', am.join(', '));
    } else if (storeType === 'produto') {
      add('Categoria', pickItemField(current, ['category', 'categoria']));
      add('SKU', pickItemField(current, ['sku']));
      add('Marca', pickItemField(current, ['brand', 'marca']));
      const promo = pickItemField(current, ['promotionalPrice', 'promoPrice', 'precoPromocional']);
      if (promo !== undefined) add('Preço promocional', formatCurrency(promo as number | string));
      add('Condição', pickItemField(current, ['condition', 'condicao']));
      const colors = pickItemField<unknown>(current, ['colors', 'cores']);
      if (Array.isArray(colors) && colors.length > 0) add('Cores', colors.join(', '));
      const inStock = pickItemField<boolean>(current, ['inStock']);
      if (inStock !== undefined) add('Em estoque', inStock ? 'Sim' : 'Não');
      add('Quantidade em estoque', pickItemField(current, ['stockQuantity', 'estoque']));
    } else if (storeType === 'servico') {
      add('Categoria', pickItemField(current, ['category', 'categoria']));
      add('Tipo de preço', pickItemField(current, ['priceType', 'tipoPreco']));
      add('Duração estimada', pickItemField(current, ['estimatedDuration', 'duracaoEstimada']));
      const inc = pickItemField<unknown>(current, ['includedItems', 'itensInclusos']);
      if (Array.isArray(inc) && inc.length > 0) add('Itens inclusos', inc.join(', '));
      else if (typeof inc === 'string' && inc) add('Itens inclusos', inc);
    }

    return rows;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 px-5 py-4">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white truncate">
            {item?.title || 'Detalhes do anúncio'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar detalhes"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {error !== null && <ErrorBanner error={error} />}

          {isLoading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-slate-500 dark:text-slate-400">
              <Loader2 className="h-5 w-5 animate-spin text-blue-600 dark:text-blue-400" />
              <span className="text-sm">Carregando anúncio...</span>
            </div>
          ) : item ? (
            <>
              {item.images && item.images.length > 0 && (
                <div className="space-y-2.5">
                  <div className="aspect-video w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800">
                    <img
                      src={resolveMediaUrl(item.images[activeImgIdx] || item.images[0])}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  {item.images.length > 1 && (
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {item.images.map((img, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setActiveImgIdx(i)}
                          className={`h-14 w-20 rounded-lg overflow-hidden border-2 shrink-0 ${
                            i === activeImgIdx ? 'border-blue-600 dark:border-blue-500' : 'border-transparent opacity-70'
                          }`}
                        >
                          <img
                            src={resolveMediaUrl(img)}
                            alt={`${item.title} ${i + 1}`}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <div>
                  <p className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {item.price !== undefined && item.price !== null
                      ? formatCurrency(item.price)
                      : 'Sob consulta'}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Status: <span className="font-medium text-slate-700 dark:text-slate-300">{item.status}</span>
                    {item.featured && (
                      <>
                        <span className="mx-1.5 text-slate-300 dark:text-slate-700" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-medium text-blue-600 dark:text-blue-400">Em destaque</span>
                      </>
                    )}
                    {item.updatedAt && (
                      <>
                        <span className="mx-1.5 text-slate-300 dark:text-slate-700" aria-hidden="true">
                          ·
                        </span>
                        <span>Atualizado em {formatDateTime(item.updatedAt)}</span>
                      </>
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {publicItemUrl && (
                    <button
                      type="button"
                      onClick={handleCopyItemLink}
                      className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
                    >
                      {copiedLink ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span>Link copiado</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copiar link</span>
                        </>
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsShareOpen(true)}
                    className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 px-3 py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 whitespace-nowrap"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span>Post para WhatsApp</span>
                  </button>
                  {publicItemUrl && (
                    <a
                      href={publicItemUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 whitespace-nowrap"
                    >
                      <span>Ver no site</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>

              {item.description && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Descrição</h3>
                  <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                    {item.description}
                  </p>
                </div>
              )}

              {buildSpecs(item).length > 0 && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <dl className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                    {buildSpecs(item).map((row) => (
                      <div
                        key={row.label}
                        className="flex items-start justify-between gap-4 px-4 py-2.5 bg-white dark:bg-slate-900"
                      >
                        <dt className="text-slate-500 dark:text-slate-400 shrink-0">{row.label}</dt>
                        <dd className="font-medium text-slate-900 dark:text-white text-right">{row.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </>
          ) : null}
        </div>

        {item && (
          <div className="border-t border-slate-200 dark:border-slate-800 px-5 py-3.5 bg-slate-50 dark:bg-slate-950/60 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onDelete(item)}
              className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-800/70 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
            >
              <Trash2 className="h-4 w-4" />
              <span>Excluir</span>
            </button>

            <button
              type="button"
              onClick={() => onEdit(item.id)}
              className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition-colors"
            >
              <Edit3 className="h-4 w-4" />
              <span>Editar anúncio</span>
            </button>
          </div>
        )}
      </div>

      {item && (
        <ItemShareModal
          open={isShareOpen}
          item={item}
          store={store}
          storeType={storeType}
          priceText={priceText}
          itemUrl={publicItemUrl || 'https://www.3facil.com'}
          onClose={() => setIsShareOpen(false)}
        />
      )}
    </div>
  );
}
