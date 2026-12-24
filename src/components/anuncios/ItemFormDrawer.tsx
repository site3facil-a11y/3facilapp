import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Link2,
  Loader2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import {
  IMOVEL_FINALIDADES,
  IMOVEL_TIPOS,
  PRODUTO_CONDICOES,
  SERVICO_PRECO_TIPOS,
  VEICULO_CAMBIOS,
  VEICULO_COMBUSTIVEIS,
  getStoreConfig,
  pickItemField,
} from '../../config/storeModels';
import { useAuth } from '../../context/AuthContext';
import { ApiError, itemsApi, uploadsApi } from '../../services/api';
import type { CatalogItem, ItemStatus, ItemVariation, StoreType } from '../../types/api';
import { useBackHandler } from '../../utils/androidBackStack';
import { extractUploadFilename, resolveMediaUrl } from '../../utils/formatters';
import { compressImageFile } from '../../utils/imageCompressor';
import { ErrorBanner } from '../ui/ErrorBanner';

interface ItemFormDrawerProps {
  open: boolean;
  storeType: StoreType;
  editingItemId: string | null;
  onClose: () => void;
  onSaved: () => void;
}

interface FormState {
  title: string;
  description: string;
  price: string;
  status: ItemStatus;
  featured: boolean;
  images: string[];

  // Veículo
  brand: string;
  model: string;
  version: string;
  yearFab: string;
  yearModel: string;
  mileage: string;
  transmission: string;
  fuel: string;
  color: string;
  doors: string;
  plateEnd: string;
  fipePrice: string;
  uniqueOwner: boolean;
  inspectionsDone: boolean;
  warranty: boolean;
  accessoriesText: string;

  // Imóvel
  propertyType: string;
  purpose: string;
  area: string;
  bedrooms: string;
  suites: string;
  bathrooms: string;
  parkingSpaces: string;
  address: string;
  neighborhood: string;
  city: string;
  state: string;
  condoFee: string;
  iptu: string;
  amenitiesText: string;

  // Produto
  category: string;
  sku: string;
  colorsText: string;
  promotionalPrice: string;
  inStock: boolean;
  stockQuantity: string;
  condition: string;
  variations: Array<{ name: string; optionsText: string }>;

  // Serviço
  priceType: string;
  estimatedDuration: string;
  includedItemsText: string;
}

const INITIAL_FORM: FormState = {
  title: '',
  description: '',
  price: '',
  status: 'ativo',
  featured: false,
  images: [],

  brand: '',
  model: '',
  version: '',
  yearFab: '',
  yearModel: '',
  mileage: '',
  transmission: 'automatico',
  fuel: 'flex',
  color: '',
  doors: '4',
  plateEnd: '',
  fipePrice: '',
  uniqueOwner: false,
  inspectionsDone: false,
  warranty: false,
  accessoriesText: '',

  propertyType: 'apartamento',
  purpose: 'venda',
  area: '',
  bedrooms: '',
  suites: '',
  bathrooms: '',
  parkingSpaces: '',
  address: '',
  neighborhood: '',
  city: '',
  state: '',
  condoFee: '',
  iptu: '',
  amenitiesText: '',

  category: '',
  sku: '',
  colorsText: '',
  promotionalPrice: '',
  inStock: true,
  stockQuantity: '',
  condition: 'novo',
  variations: [],

  priceType: 'fixo',
  estimatedDuration: '',
  includedItemsText: '',
};

function toStr(val: unknown): string {
  if (val === undefined || val === null) return '';
  return String(val);
}

function toNum(val: string): number | undefined {
  const cleaned = val.trim().replace(',', '.');
  if (!cleaned) return undefined;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : undefined;
}

function listFieldToLines(raw: unknown): string {
  if (Array.isArray(raw)) return raw.map(String).join('\n');
  if (typeof raw === 'string') return raw;
  return '';
}

function hydrateFormFromItem(item: CatalogItem): FormState {
  const rawVars = pickItemField<unknown>(item, ['variations', 'variacoes']);
  const variations: Array<{ name: string; optionsText: string }> = [];
  if (Array.isArray(rawVars)) {
    rawVars.forEach((v) => {
      if (v && typeof v === 'object') {
        const obj = v as ItemVariation;
        variations.push({
          name: obj.name || '',
          optionsText: Array.isArray(obj.options) ? obj.options.join(', ') : '',
        });
      } else if (typeof v === 'string') {
        variations.push({ name: 'Opção', optionsText: v });
      }
    });
  }

  const rawColors = pickItemField<unknown>(item, ['colors', 'cores']);
  const colorsText = Array.isArray(rawColors)
    ? rawColors.map(String).join(', ')
    : typeof rawColors === 'string'
      ? rawColors
      : '';

  const inStockVal = pickItemField<boolean>(item, ['inStock']);

  return {
    title: item.title || '',
    description: item.description || '',
    price: item.price !== undefined && item.price !== null ? String(item.price) : '',
    status: item.status || 'ativo',
    featured: Boolean(item.featured),
    images: Array.isArray(item.images) ? item.images : [],

    brand: toStr(pickItemField(item, ['brand', 'marca'])),
    model: toStr(pickItemField(item, ['model', 'modelo'])),
    version: toStr(pickItemField(item, ['version', 'versao'])),
    yearFab: toStr(pickItemField(item, ['yearFab', 'yearFabrication', 'anoFabricacao'])),
    yearModel: toStr(pickItemField(item, ['yearModel', 'anoModelo'])),
    mileage: toStr(pickItemField(item, ['mileage', 'km'])),
    transmission: toStr(pickItemField(item, ['transmission', 'cambio'])) || 'automatico',
    fuel: toStr(pickItemField(item, ['fuel', 'combustivel'])) || 'flex',
    color: toStr(pickItemField(item, ['color', 'cor'])),
    doors: toStr(pickItemField(item, ['doors', 'portas'])),
    plateEnd: toStr(pickItemField(item, ['plateEnd', 'finalPlaca'])),
    fipePrice: toStr(pickItemField(item, ['fipePrice', 'fipe'])),
    uniqueOwner: Boolean(pickItemField<boolean>(item, ['uniqueOwner'])),
    inspectionsDone: Boolean(pickItemField<boolean>(item, ['inspectionsDone'])),
    warranty: Boolean(pickItemField<boolean>(item, ['warranty'])),
    accessoriesText: listFieldToLines(pickItemField(item, ['accessories', 'opcionais'])),

    propertyType: toStr(pickItemField(item, ['propertyType', 'tipoImovel', 'tipo'])) || 'apartamento',
    purpose: toStr(pickItemField(item, ['transactionType', 'purpose', 'finalidade'])) || 'venda',
    area: toStr(pickItemField(item, ['areaUtil', 'area'])),
    bedrooms: toStr(pickItemField(item, ['bedrooms', 'quartos'])),
    suites: toStr(pickItemField(item, ['suites'])),
    bathrooms: toStr(pickItemField(item, ['bathrooms', 'banheiros'])),
    parkingSpaces: toStr(pickItemField(item, ['garageSpots', 'parkingSpaces', 'vagas'])),
    address: toStr(pickItemField(item, ['address', 'endereco'])),
    neighborhood: toStr(pickItemField(item, ['neighborhood', 'bairro'])),
    city: toStr(pickItemField(item, ['city', 'cidade'])),
    state: toStr(pickItemField(item, ['state', 'uf'])),
    condoFee: toStr(pickItemField(item, ['condoFee', 'condominio'])),
    iptu: toStr(pickItemField(item, ['iptu'])),
    amenitiesText: listFieldToLines(pickItemField(item, ['amenities', 'comodidades'])),

    category: toStr(pickItemField(item, ['category', 'categoria'])),
    sku: toStr(pickItemField(item, ['sku'])),
    colorsText,
    promotionalPrice: toStr(
      pickItemField(item, ['promotionalPrice', 'promoPrice', 'precoPromocional'])
    ),
    inStock: inStockVal === undefined ? true : Boolean(inStockVal),
    stockQuantity: toStr(pickItemField(item, ['stockQuantity', 'estoque'])),
    condition: toStr(pickItemField(item, ['condition', 'condicao'])) || 'novo',
    variations,

    priceType: toStr(pickItemField(item, ['priceType', 'tipoPreco'])) || 'fixo',
    estimatedDuration: toStr(pickItemField(item, ['estimatedDuration', 'duracaoEstimada'])),
    includedItemsText: listFieldToLines(pickItemField(item, ['includedItems', 'itensInclusos'])),
  };
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

function buildItemPayload(
  form: FormState,
  storeType: StoreType,
  storeId?: string
): Record<string, unknown> {
  const priceNum = toNum(form.price);
  const base: Record<string, unknown> = {
    itemType: storeType,
    storeId: storeId || undefined,
    title: form.title.trim(),
    description: form.description.trim(),
    status: form.status,
    featured: form.featured,
    images: form.images,
    price: priceNum ?? 0,
  };

  if (storeType === 'veiculo') {
    const accessories = form.accessoriesText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    return stripUndefined({
      ...base,
      brand: form.brand.trim() || undefined,
      model: form.model.trim() || undefined,
      version: form.version.trim() || undefined,
      yearFab: toNum(form.yearFab),
      yearModel: toNum(form.yearModel),
      mileage: toNum(form.mileage),
      transmission: form.transmission.trim() || undefined,
      fuel: form.fuel.trim() || undefined,
      color: form.color.trim() || undefined,
      doors: toNum(form.doors),
      plateEnd: form.plateEnd.trim() || undefined,
      fipePrice: toNum(form.fipePrice),
      uniqueOwner: form.uniqueOwner,
      inspectionsDone: form.inspectionsDone,
      warranty: form.warranty,
      accessories: accessories.length > 0 ? accessories : undefined,
    });
  }

  if (storeType === 'imovel') {
    const amenities = form.amenitiesText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    return stripUndefined({
      ...base,
      propertyType: form.propertyType,
      transactionType: form.purpose,
      areaUtil: toNum(form.area),
      bedrooms: toNum(form.bedrooms),
      suites: toNum(form.suites),
      bathrooms: toNum(form.bathrooms),
      garageSpots: toNum(form.parkingSpaces),
      address: form.address.trim() || undefined,
      neighborhood: form.neighborhood.trim() || undefined,
      city: form.city.trim() || undefined,
      state: form.state.trim().toUpperCase() || undefined,
      condoFee: toNum(form.condoFee),
      iptu: toNum(form.iptu),
      amenities: amenities.length > 0 ? amenities : undefined,
    });
  }

  if (storeType === 'produto') {
    const cleanedVariations = form.variations
      .map((v) => ({
        name: v.name.trim(),
        options: v.optionsText
          .split(',')
          .map((o) => o.trim())
          .filter(Boolean),
      }))
      .filter((v) => v.name && v.options.length > 0);

    const colors = form.colorsText
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);

    const promo = toNum(form.promotionalPrice);

    return stripUndefined({
      ...base,
      category: form.category.trim() || 'Geral',
      sku: form.sku.trim() || undefined,
      brand: form.brand.trim() || undefined,
      colors: colors.length > 0 ? colors : undefined,
      promotionalPrice: promo && promo > 0 ? promo : undefined,
      inStock: form.inStock,
      stockQuantity: toNum(form.stockQuantity) ?? 0,
      condition: form.condition,
      variations: cleanedVariations.length > 0 ? cleanedVariations : undefined,
    });
  }

  // servico
  const includedItems = form.includedItemsText
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  return stripUndefined({
    ...base,
    category: form.category.trim() || 'Geral',
    priceType: form.priceType,
    estimatedDuration: form.estimatedDuration.trim() || undefined,
    includedItems,
  });
}

export function ItemFormDrawer({
  open,
  storeType,
  editingItemId,
  onClose,
  onSaved,
}: ItemFormDrawerProps) {
  const { store, user } = useAuth();
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [loadedStoreId, setLoadedStoreId] = useState<string | undefined>(undefined);
  const [imageLinkInput, setImageLinkInput] = useState('');
  const [isLoadingItem, setIsLoadingItem] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [removingImageIdx, setRemovingImageIdx] = useState<number | null>(null);
  const [error, setError] = useState<unknown>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const storeCfg = getStoreConfig(storeType);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setImageLinkInput('');
    if (!editingItemId) {
      setLoadedStoreId(store?.id || user?.storeId);
      setForm({
        ...INITIAL_FORM,
        status: storeType === 'veiculo' || storeType === 'imovel' ? 'disponivel' : 'ativo',
      });
      return;
    }

    let active = true;
    setIsLoadingItem(true);
    itemsApi
      .get(editingItemId)
      .then((item) => {
        if (active) {
          setLoadedStoreId(item.storeId || store?.id || user?.storeId);
          setForm(hydrateFormFromItem(item));
        }
      })
      .catch((err) => {
        if (active) setError(err);
      })
      .finally(() => {
        if (active) setIsLoadingItem(false);
      });

    return () => {
      active = false;
    };
  }, [open, editingItemId, store?.id, user?.storeId, storeType]);

  useBackHandler(open, onClose);

  if (!open) return null;

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setError(null);
    setIsUploading(true);
    const activeStoreId = loadedStoreId || store?.id || user?.storeId;
    try {
      const uploadedUrls: string[] = [];
      for (const rawFile of Array.from(files)) {
        const compressed = await compressImageFile(rawFile);
        const res = await uploadsApi.upload(compressed, activeStoreId);
        if (res.url) uploadedUrls.push(res.url);
      }
      setForm((prev) => ({
        ...prev,
        images: [...prev.images, ...uploadedUrls],
      }));
    } catch (err) {
      setError(err);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  function handleAddImageLink() {
    const trimmed = imageLinkInput.trim();
    if (!trimmed) return;
    setForm((prev) => ({
      ...prev,
      images: [...prev.images, trimmed],
    }));
    setImageLinkInput('');
  }

  function handleMovePhoto(idx: number, delta: -1 | 1) {
    setForm((prev) => {
      const target = idx + delta;
      if (target < 0 || target >= prev.images.length) return prev;
      const next = [...prev.images];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return { ...prev, images: next };
    });
  }

  async function handleRemovePhoto(url: string, idx: number) {
    setError(null);
    setRemovingImageIdx(idx);
    try {
      const cleanPath = url.split('?')[0].split('#')[0];
      const isHostedUpload =
        cleanPath.startsWith('/uploads/') ||
        cleanPath.startsWith('uploads/') ||
        cleanPath.includes('/uploads/');
      const filename = isHostedUpload ? extractUploadFilename(url) : '';
      if (filename) {
        try {
          await uploadsApi.remove(filename);
        } catch (err) {
          if (!(err instanceof ApiError && err.status === 404)) {
            throw err;
          }
        }
      }
      setForm((prev) => ({
        ...prev,
        images: prev.images.filter((_, i) => i !== idx),
      }));
    } catch (err) {
      setError(err);
    } finally {
      setRemovingImageIdx(null);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSaving(true);
    try {
      const payload = buildItemPayload(form, storeType, loadedStoreId || store?.id || user?.storeId);
      if (editingItemId) {
        await itemsApi.update(editingItemId, payload);
      } else {
        await itemsApi.create(payload);
      }
      onSaved();
    } catch (err) {
      setError(err);
    } finally {
      setIsSaving(false);
    }
  }

  const inputCls =
    'w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 px-3.5 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-600 dark:focus:border-blue-500 focus:outline-none';
  const inputMonoCls =
    'w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 px-3.5 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-600 dark:focus:border-blue-500 focus:outline-none';
  const textareaCls =
    'w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-600 dark:focus:border-blue-500 focus:outline-none';
  const labelCls = 'block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="item-drawer-title"
    >
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 h-full flex flex-col shadow-2xl border-l border-slate-200 dark:border-slate-800">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 px-5 py-4 pt-safe">
          <div>
            <h2 id="item-drawer-title" className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              {editingItemId ? 'Editar anúncio' : storeCfg.newItemLabel}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Formulário completo para {storeCfg.label}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar formulário"
            className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-white transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-5 space-y-6 pb-safe">
          {error !== null && <ErrorBanner error={error} onDismiss={() => setError(null)} />}

          {isLoadingItem ? (
            <div className="py-12 flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 gap-2">
              <Loader2 className="h-6 w-6 animate-spin text-blue-600 dark:text-blue-400" />
              <span className="text-sm">Carregando dados do anúncio...</span>
            </div>
          ) : (
            <>
              {/* Fotos */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-semibold text-slate-900 dark:text-white">Fotos do anúncio</label>
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-60"
                  >
                    {isUploading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                    )}
                    <span>{isUploading ? 'Enviando...' : 'Adicionar fotos'}</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                </div>

                {form.images.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 py-6 px-4 text-center hover:border-blue-600 dark:hover:border-blue-500 hover:bg-blue-50/40 dark:hover:bg-blue-950/30 transition-colors"
                  >
                    <ImagePlus className="mx-auto h-6 w-6 text-slate-400 dark:text-slate-500" />
                    <p className="mt-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                      Clique para enviar fotos do celular
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      A primeira foto será usada como capa na vitrine
                    </p>
                  </button>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                    {form.images.map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        className="relative aspect-square rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 overflow-hidden group"
                      >
                        <img
                          src={resolveMediaUrl(url)}
                          alt={`Foto ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                        {idx === 0 && (
                          <span className="absolute top-1.5 left-1.5 rounded-md bg-blue-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                            Capa
                          </span>
                        )}
                        <button
                          type="button"
                          disabled={removingImageIdx === idx}
                          onClick={() => handleRemovePhoto(url, idx)}
                          aria-label={`Remover foto ${idx + 1}`}
                          className="absolute top-1.5 right-1.5 h-7 w-7 flex items-center justify-center rounded-lg bg-slate-900/75 text-white hover:bg-rose-600 transition-colors"
                        >
                          {removingImageIdx === idx ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                        </button>
                        {form.images.length > 1 && (
                          <div className="absolute bottom-1.5 inset-x-1.5 flex items-center justify-between gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMovePhoto(idx, -1)}
                              aria-label="Mover foto para esquerda"
                              className="h-6 w-6 flex items-center justify-center rounded-md bg-slate-900/75 text-white disabled:opacity-30"
                            >
                              <ArrowLeft className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === form.images.length - 1}
                              onClick={() => handleMovePhoto(idx, 1)}
                              aria-label="Mover foto para direita"
                              className="h-6 w-6 flex items-center justify-center rounded-md bg-slate-900/75 text-white disabled:opacity-30"
                            >
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Link2
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      type="url"
                      value={imageLinkInput}
                      onChange={(e) => setImageLinkInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddImageLink();
                        }
                      }}
                      placeholder="Ou cole o link direto de uma imagem (https://...)"
                      className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={!imageLinkInput.trim()}
                    onClick={handleAddImageLink}
                    className="min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 whitespace-nowrap"
                  >
                    Adicionar URL
                  </button>
                </div>
              </section>

              {/* Informações principais */}
              <section className="space-y-4 border-t border-slate-200 dark:border-slate-800 pt-5">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Informações principais</h3>

                <div>
                  <label className={labelCls}>Título do anúncio *</label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder={
                      storeType === 'veiculo'
                        ? 'Ex.: Honda Civic EXL 2.0 Automático'
                        : storeType === 'imovel'
                          ? 'Ex.: Apartamento 3 quartos no Centro'
                          : storeType === 'servico'
                            ? 'Ex.: Revisão completa de ar-condicionado'
                            : 'Ex.: Tênis Running Pro Masculino'
                    }
                    className={inputCls}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelCls}>
                      Preço (R$) {storeType === 'servico' && form.priceType === 'sob_consulta' ? '' : '*'}
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required={!(storeType === 'servico' && form.priceType === 'sob_consulta')}
                      value={form.price}
                      onChange={(e) => setForm({ ...form, price: e.target.value })}
                      placeholder="0,00"
                      className={inputMonoCls}
                    />
                  </div>

                  <div>
                    <label className={labelCls}>Status do anúncio</label>
                    <select
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value })}
                      className={inputCls}
                    >
                      <option value="ativo">Ativo</option>
                      <option value="disponivel">Disponível</option>
                      <option value="pausado">Pausado</option>
                      <option value="inativo">Inativo</option>
                      <option value="rascunho">Rascunho</option>
                      <option value="reservado">Reservado</option>
                      <option value="vendido">Vendido / Concluído</option>
                      <option value="alugado">Alugado</option>
                      <option value="esgotado">Esgotado</option>
                    </select>
                  </div>
                </div>

                <label className="flex items-center gap-2.5 min-h-[40px] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 accent-blue-600 focus:ring-blue-600"
                  />
                  <span className="text-sm text-slate-700 dark:text-slate-300">
                    Exibir como anúncio em destaque na vitrine
                  </span>
                </label>

                <div>
                  <label className={labelCls}>Descrição</label>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Detalhes importantes para o cliente..."
                    className={textareaCls}
                  />
                </div>
              </section>

              {/* Campos específicos por store.type */}
              {storeType === 'veiculo' && (
                <section className="space-y-4 border-t border-slate-200 dark:border-slate-800 pt-5">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Ficha técnica do veículo</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>Marca</label>
                      <input
                        type="text"
                        value={form.brand}
                        onChange={(e) => setForm({ ...form, brand: e.target.value })}
                        placeholder="Ex.: Honda"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Modelo</label>
                      <input
                        type="text"
                        value={form.model}
                        onChange={(e) => setForm({ ...form, model: e.target.value })}
                        placeholder="Ex.: Civic"
                        className={inputCls}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className={labelCls}>Versão / Motor</label>
                      <input
                        type="text"
                        value={form.version}
                        onChange={(e) => setForm({ ...form, version: e.target.value })}
                        placeholder="Ex.: 2.0 EXL 16V Flex 4P Automático"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Ano fabricação</label>
                      <input
                        type="number"
                        value={form.yearFab}
                        onChange={(e) => setForm({ ...form, yearFab: e.target.value })}
                        placeholder="2023"
                        className={inputMonoCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Ano modelo</label>
                      <input
                        type="number"
                        value={form.yearModel}
                        onChange={(e) => setForm({ ...form, yearModel: e.target.value })}
                        placeholder="2024"
                        className={inputMonoCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Quilometragem (km)</label>
                      <input
                        type="number"
                        min="0"
                        value={form.mileage}
                        onChange={(e) => setForm({ ...form, mileage: e.target.value })}
                        placeholder="34000"
                        className={inputMonoCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Câmbio</label>
                      <select
                        value={form.transmission}
                        onChange={(e) => setForm({ ...form, transmission: e.target.value })}
                        className={inputCls}
                      >
                        {VEICULO_CAMBIOS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>Combustível</label>
                      <select
                        value={form.fuel}
                        onChange={(e) => setForm({ ...form, fuel: e.target.value })}
                        className={inputCls}
                      >
                        {VEICULO_COMBUSTIVEIS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>Cor</label>
                      <input
                        type="text"
                        value={form.color}
                        onChange={(e) => setForm({ ...form, color: e.target.value })}
                        placeholder="Prata Lunar"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Portas</label>
                      <input
                        type="number"
                        min="1"
                        max="6"
                        value={form.doors}
                        onChange={(e) => setForm({ ...form, doors: e.target.value })}
                        placeholder="4"
                        className={inputMonoCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Final da placa</label>
                      <input
                        type="text"
                        value={form.plateEnd}
                        onChange={(e) => setForm({ ...form, plateEnd: e.target.value })}
                        placeholder="Ex.: Final 8"
                        className={inputCls}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className={labelCls}>Valor Tabela FIPE (R$)</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={form.fipePrice}
                        onChange={(e) => setForm({ ...form, fipePrice: e.target.value })}
                        placeholder="118500"
                        className={inputMonoCls}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4 pt-1">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={form.uniqueOwner}
                        onChange={(e) => setForm({ ...form, uniqueOwner: e.target.checked })}
                        className="h-4 w-4 rounded accent-blue-600"
                      />
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        Único dono
                      </span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={form.inspectionsDone}
                        onChange={(e) => setForm({ ...form, inspectionsDone: e.target.checked })}
                        className="h-4 w-4 rounded accent-blue-600"
                      />
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        Revisões em dia
                      </span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={form.warranty}
                        onChange={(e) => setForm({ ...form, warranty: e.target.checked })}
                        className="h-4 w-4 rounded accent-blue-600"
                      />
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        Garantia
                      </span>
                    </label>
                  </div>

                  <div>
                    <label className={labelCls}>Opcionais e acessórios (um por linha)</label>
                    <textarea
                      rows={3}
                      value={form.accessoriesText}
                      onChange={(e) => setForm({ ...form, accessoriesText: e.target.value })}
                      placeholder={"Ar Condicionado Digital\nBancos em Couro\nCâmera de Ré"}
                      className={textareaCls}
                    />
                  </div>
                </section>
              )}

              {storeType === 'imovel' && (
                <section className="space-y-4 border-t border-slate-200 dark:border-slate-800 pt-5">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Dados do imóvel</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>Tipo do imóvel</label>
                      <select
                        value={form.propertyType}
                        onChange={(e) => setForm({ ...form, propertyType: e.target.value })}
                        className={inputCls}
                      >
                        {IMOVEL_TIPOS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>Finalidade</label>
                      <select
                        value={form.purpose}
                        onChange={(e) => setForm({ ...form, purpose: e.target.value })}
                        className={inputCls}
                      >
                        {IMOVEL_FINALIDADES.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>Área útil (m²)</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={form.area}
                        onChange={(e) => setForm({ ...form, area: e.target.value })}
                        placeholder="85"
                        className={inputMonoCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Quartos</label>
                      <input
                        type="number"
                        min="0"
                        value={form.bedrooms}
                        onChange={(e) => setForm({ ...form, bedrooms: e.target.value })}
                        placeholder="3"
                        className={inputMonoCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Suítes</label>
                      <input
                        type="number"
                        min="0"
                        value={form.suites}
                        onChange={(e) => setForm({ ...form, suites: e.target.value })}
                        placeholder="1"
                        className={inputMonoCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Banheiros</label>
                      <input
                        type="number"
                        min="0"
                        value={form.bathrooms}
                        onChange={(e) => setForm({ ...form, bathrooms: e.target.value })}
                        placeholder="2"
                        className={inputMonoCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Vagas</label>
                      <input
                        type="number"
                        min="0"
                        value={form.parkingSpaces}
                        onChange={(e) => setForm({ ...form, parkingSpaces: e.target.value })}
                        placeholder="2"
                        className={inputMonoCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Bairro</label>
                      <input
                        type="text"
                        value={form.neighborhood}
                        onChange={(e) => setForm({ ...form, neighborhood: e.target.value })}
                        placeholder="Centro"
                        className={inputCls}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className={labelCls}>Endereço / Rua (opcional)</label>
                      <input
                        type="text"
                        value={form.address}
                        onChange={(e) => setForm({ ...form, address: e.target.value })}
                        placeholder="Av. Mário Covas, 1500"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Cidade</label>
                      <input
                        type="text"
                        value={form.city}
                        onChange={(e) => setForm({ ...form, city: e.target.value })}
                        placeholder="Belém"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>UF</label>
                      <input
                        type="text"
                        maxLength={2}
                        value={form.state}
                        onChange={(e) => setForm({ ...form, state: e.target.value.toUpperCase() })}
                        placeholder="PA"
                        className={`${inputCls} uppercase`}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Condomínio (R$)</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={form.condoFee}
                        onChange={(e) => setForm({ ...form, condoFee: e.target.value })}
                        placeholder="650"
                        className={inputMonoCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>IPTU (R$)</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={form.iptu}
                        onChange={(e) => setForm({ ...form, iptu: e.target.value })}
                        placeholder="180"
                        className={inputMonoCls}
                      />
                    </div>
                  </div>

                  <div>
                    <label className={labelCls}>Lazer e comodidades (uma por linha)</label>
                    <textarea
                      rows={3}
                      value={form.amenitiesText}
                      onChange={(e) => setForm({ ...form, amenitiesText: e.target.value })}
                      placeholder={"Piscina adulto e infantil\nPortaria 24 horas\nAcademia equipada"}
                      className={textareaCls}
                    />
                  </div>
                </section>
              )}

              {storeType === 'produto' && (
                <section className="space-y-4 border-t border-slate-200 dark:border-slate-800 pt-5">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Detalhes do produto</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>Categoria</label>
                      <input
                        type="text"
                        value={form.category}
                        onChange={(e) => setForm({ ...form, category: e.target.value })}
                        placeholder="Ex.: Áudio & Fones"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Código SKU</label>
                      <input
                        type="text"
                        value={form.sku}
                        onChange={(e) => setForm({ ...form, sku: e.target.value })}
                        placeholder="Ex.: AUD-850-BLK"
                        className={inputMonoCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Marca</label>
                      <input
                        type="text"
                        value={form.brand}
                        onChange={(e) => setForm({ ...form, brand: e.target.value })}
                        placeholder="Ex.: SoundPro"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Preço promocional (R$)</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={form.promotionalPrice}
                        onChange={(e) => setForm({ ...form, promotionalPrice: e.target.value })}
                        placeholder="Opcional"
                        className={inputMonoCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Condição</label>
                      <select
                        value={form.condition}
                        onChange={(e) => setForm({ ...form, condition: e.target.value })}
                        className={inputCls}
                      >
                        {PRODUTO_CONDICOES.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>Quantidade em estoque</label>
                      <input
                        type="number"
                        min="0"
                        value={form.stockQuantity}
                        onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })}
                        placeholder="10"
                        className={inputMonoCls}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className={labelCls}>Cores disponíveis (separadas por vírgula)</label>
                      <input
                        type="text"
                        value={form.colorsText}
                        onChange={(e) => setForm({ ...form, colorsText: e.target.value })}
                        placeholder="Preto Fosco, Prata, Azul Marinho"
                        className={inputCls}
                      />
                    </div>
                    <div className="sm:col-span-2 flex items-center">
                      <label className="flex items-center gap-2.5 min-h-[40px] cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={form.inStock}
                          onChange={(e) => setForm({ ...form, inStock: e.target.checked })}
                          className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 accent-blue-600 focus:ring-blue-600"
                        />
                        <span className="text-sm text-slate-700 dark:text-slate-300">Disponível em estoque</span>
                      </label>
                    </div>
                  </div>

                  {/* Variações */}
                  <div className="pt-2 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        Variações (opcional)
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            variations: [...form.variations, { name: '', optionsText: '' }],
                          })
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Adicionar variação</span>
                      </button>
                    </div>

                    {form.variations.map((variation, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                        <input
                          type="text"
                          value={variation.name}
                          onChange={(e) => {
                            const next = [...form.variations];
                            next[idx] = { ...next[idx], name: e.target.value };
                            setForm({ ...form, variations: next });
                          }}
                          placeholder="Ex.: Tamanho"
                          className="col-span-4 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 px-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-600 dark:focus:border-blue-500 focus:outline-none"
                        />
                        <input
                          type="text"
                          value={variation.optionsText}
                          onChange={(e) => {
                            const next = [...form.variations];
                            next[idx] = { ...next[idx], optionsText: e.target.value };
                            setForm({ ...form, variations: next });
                          }}
                          placeholder="P, M, G, GG"
                          className="col-span-7 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 px-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-600 dark:focus:border-blue-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setForm({
                              ...form,
                              variations: form.variations.filter((_, i) => i !== idx),
                            });
                          }}
                          aria-label="Remover variação"
                          className="col-span-1 min-h-[40px] flex items-center justify-center rounded-lg text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {storeType === 'servico' && (
                <section className="space-y-4 border-t border-slate-200 dark:border-slate-800 pt-5">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Detalhes do serviço</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>Categoria</label>
                      <input
                        type="text"
                        value={form.category}
                        onChange={(e) => setForm({ ...form, category: e.target.value })}
                        placeholder="Ex.: Climatização"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Tipo de preço</label>
                      <select
                        value={form.priceType}
                        onChange={(e) => setForm({ ...form, priceType: e.target.value })}
                        className={inputCls}
                      >
                        {SERVICO_PRECO_TIPOS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className={labelCls}>Duração estimada</label>
                      <input
                        type="text"
                        value={form.estimatedDuration}
                        onChange={(e) => setForm({ ...form, estimatedDuration: e.target.value })}
                        placeholder="Ex.: 2 horas"
                        className={inputCls}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className={labelCls}>Itens inclusos no pacote (um por linha)</label>
                      <textarea
                        rows={3}
                        value={form.includedItemsText}
                        onChange={(e) => setForm({ ...form, includedItemsText: e.target.value })}
                        placeholder={"Higienização completa\nVerificação de gás\nTeste de funcionamento"}
                        className={textareaCls}
                      />
                    </div>
                  </div>
                </section>
              )}
            </>
          )}

          {/* Sticky footer inside form */}
          <div className="sticky bottom-0 -mx-5 -mb-5 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-4 flex items-center justify-end gap-3">
            <button
              type="button"
              disabled={isSaving}
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving || isLoadingItem || isUploading}
              className="min-h-[44px] rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors disabled:opacity-60"
            >
              {isSaving ? 'Salvando...' : editingItemId ? 'Salvar alterações' : 'Publicar anúncio'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
