import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  ImagePlus,
  KeyRound,
  Loader2,
  QrCode,
  Save,
  Share2,
  Store,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { NotificationSettingsCard } from '../components/loja/NotificationSettingsCard';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { getStoreConfig } from '../config/storeModels';
import { useAuth } from '../context/AuthContext';
import { authApi, storesApi, uploadsApi } from '../services/api';
import type { StoreInfo } from '../types/api';
import { getPublicStoreUrl, resolveMediaUrl } from '../utils/formatters';
import { compressImageFile } from '../utils/imageCompressor';
import { getSegmentDefaultColor } from '../utils/storeTheme';

interface StoreFormState {
  name: string;
  slogan: string;
  description: string;
  whatsapp: string;
  phone: string;
  instagram: string;
  email: string;
  ownerName: string;
  ownerDocument: string;
  logoUrl: string;
  themeColor: string;
  address: string;
  neighborhood: string;
  city: string;
  state: string;
  isPublished: boolean;
}

function toFormState(store: StoreInfo | null, fallbackEmail?: string): StoreFormState {
  return {
    name: store?.name || '',
    slogan: store?.slogan || '',
    description: store?.description || '',
    whatsapp: store?.whatsapp || '',
    phone: store?.phone || '',
    instagram: store?.instagram || '',
    email: store?.email || store?.ownerEmail || fallbackEmail || '',
    ownerName: store?.ownerName || '',
    ownerDocument: store?.ownerDocument || '',
    logoUrl: store?.logoUrl || store?.logo || '',
    themeColor: store?.themeColor || getSegmentDefaultColor(store?.type),
    address: store?.address || '',
    neighborhood: store?.neighborhood || '',
    city: store?.city || '',
    state: store?.state || '',
    isPublished: store?.isPublished ?? true,
  };
}

export function LojaPage() {
  const { user, store, mergeStore, refreshStoreOverview } = useAuth();
  const storeCfg = getStoreConfig(store?.type);
  const storeId = store?.id || user?.storeId || '';
  const publicUrl = getPublicStoreUrl(store?.slug);

  const [form, setForm] = useState<StoreFormState>(() => toFormState(store, user?.email));
  const [isLoadingStore, setIsLoadingStore] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isSendingReset, setIsSendingReset] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setForm(toFormState(store, user?.email));
  }, [store, user?.email]);

  useEffect(() => {
    if (!storeId) return;
    let active = true;
    setIsLoadingStore(true);
    storesApi
      .get(storeId)
      .then((fresh) => {
        if (!active) return;
        mergeStore(fresh);
      })
      .catch(() => {
        // Mantém os dados já carregados do /auth/me e dashboard se o endpoint restrito falhar
      })
      .finally(() => {
        if (active) setIsLoadingStore(false);
      });
    return () => {
      active = false;
    };
  }, [storeId, mergeStore]);

  async function handleCopyUrl() {
    if (!publicUrl) return;
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2200);
    } catch {
      // ignore
    }
  }

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setIsUploadingLogo(true);
    try {
      const compressed = await compressImageFile(file, { maxDimension: 800, quality: 0.85 });
      const uploaded = await uploadsApi.upload(compressed, storeId || undefined);
      if (uploaded.url) {
        setForm((prev) => ({ ...prev, logoUrl: uploaded.url }));
      }
    } catch (err) {
      setError(err);
    } finally {
      setIsUploadingLogo(false);
      if (logoInputRef.current) logoInputRef.current.value = '';
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!storeId) return;
    setError(null);
    setSaveSuccess(null);
    setIsSaving(true);
    try {
      const payload: Partial<StoreInfo> = {
        name: form.name.trim(),
        slogan: form.slogan.trim(),
        description: form.description.trim(),
        whatsapp: form.whatsapp.trim(),
        phone: form.phone.trim(),
        instagram: form.instagram.trim(),
        email: form.email.trim(),
        ownerEmail: form.email.trim(),
        ownerName: form.ownerName.trim(),
        ownerDocument: form.ownerDocument.trim(),
        logoUrl: form.logoUrl.trim(),
        themeColor: form.themeColor.trim() || getSegmentDefaultColor(store?.type),
        address: form.address.trim(),
        neighborhood: form.neighborhood.trim(),
        city: form.city.trim(),
        state: form.state.trim().toUpperCase(),
        isPublished: form.isPublished,
      };
      const updated = await storesApi.update(storeId, payload);
      mergeStore({
        ...(store || { name: form.name.trim(), type: storeCfg.type, isPublished: form.isPublished }),
        ...payload,
        ...updated,
      });
      await refreshStoreOverview(true);
      setSaveSuccess('Dados da loja atualizados e sincronizados com sua vitrine.');
    } catch (err) {
      setError(err);
    } finally {
      setIsSaving(false);
    }
  }

  async function handlePasswordReset() {
    const targetEmail = (form.email || user?.email || '').trim();
    if (!targetEmail) return;
    setError(null);
    setResetMessage(null);
    setIsSendingReset(true);
    try {
      const res = await authApi.forgotPassword(targetEmail);
      setResetMessage(
        res?.message || `Link de redefinição enviado para ${targetEmail}.`
      );
    } catch (err) {
      setError(err);
    } finally {
      setIsSendingReset(false);
    }
  }

  const inputCls =
    'w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 px-3.5 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 brand-focus';
  const labelCls = 'block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5';

  const qrUrl = publicUrl
    ? `https://api.qrserver.com/v1/create-qr-code/?size=360x360&data=${encodeURIComponent(
        publicUrl
      )}&margin=10`
    : null;

  const whatsAppShareUrl = publicUrl
    ? `https://wa.me/?text=${encodeURIComponent(
        `Acesse a vitrine online da ${form.name || store?.name || 'nossa loja'}: ${publicUrl}`
      )}`
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Minha Loja
          </h1>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            Compartilhe o link da vitrine pública e atualize os dados da loja ({storeCfg.label}).
          </p>
        </div>

        {isLoadingStore && (
          <div className="inline-flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin brand-text" />
            <span>Sincronizando perfil...</span>
          </div>
        )}
      </div>

      {/* Vitrine Pública Card */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card-strong">
        <div className="h-1 w-full brand-strip" aria-hidden="true" />
        <div className="p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl brand-badge flex items-center justify-center shrink-0">
              <Globe className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Vitrine Pública para Clientes
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Use este endereço no Instagram, WhatsApp e cartões de visita.
              </p>
            </div>
          </div>
        </div>

        {publicUrl ? (
          <>
            <div className="rounded-xl border border-slate-200/70 dark:border-slate-700/80 brand-stage-tile px-3.5 py-2.5 flex items-center justify-between gap-2">
              <span className="font-mono text-xs sm:text-sm brand-text truncate">
                {publicUrl}
              </span>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="min-h-[34px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
              >
                {copiedUrl ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-emerald-700 dark:text-emerald-400">Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copiar</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href={publicUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl brand-btn px-4 py-2 text-xs font-semibold transition-all whitespace-nowrap"
              >
                <span>Abrir vitrine</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>

              {whatsAppShareUrl && (
                <a
                  href={whatsAppShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-2 text-xs font-medium text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors whitespace-nowrap"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>Compartilhar no WhatsApp</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => setShowQr((prev) => !prev)}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
              >
                <QrCode className="h-3.5 w-3.5" />
                <span>{showQr ? 'Ocultar QR Code' : 'Ver QR Code'}</span>
              </button>
            </div>

            {showQr && qrUrl && (
              <div className="pt-2 flex flex-col items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 p-4">
                <img
                  src={qrUrl}
                  alt="QR Code da vitrine pública"
                  className="h-44 w-44 rounded-xl bg-white p-2 border border-slate-200"
                />
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Aponte a câmera do celular para abrir o catálogo diretamente.
                </p>
              </div>
            )}
          </>
        ) : (
          <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3.5 text-xs text-amber-900 dark:text-amber-200">
            O endereço público (slug) ainda não foi retornado pela API para esta sessão. Toque em atualizar no Dashboard ou entre novamente caso tenha acabado de criar a loja.
          </div>
        )}
        </div>
      </section>

      {error !== null && <ErrorBanner error={error} onDismiss={() => setError(null)} />}

      {saveSuccess && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 px-4 py-3 text-xs font-medium text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>{saveSuccess}</span>
        </div>
      )}

      {/* Formulário de Configurações da Loja */}
      <form onSubmit={handleSave} className="space-y-6">
        {/* Identidade visual */}
        <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white inline-flex items-center gap-2">
              <span className="h-7 w-7 rounded-lg brand-badge inline-flex items-center justify-center shrink-0" aria-hidden="true">
                <Store className="h-4 w-4" />
              </span>
              <span>Identidade e Dados Comerciais</span>
            </h2>

            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 brand-accent"
              />
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Vitrine publicada
              </span>
            </label>
          </div>

          {/* Logotipo */}
          <div className="flex flex-wrap items-center gap-4">
            <div className="h-16 w-16 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 overflow-hidden flex items-center justify-center shrink-0">
              {form.logoUrl ? (
                <img
                  src={resolveMediaUrl(form.logoUrl)}
                  alt="Logotipo da loja"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <Store className="h-6 w-6 text-slate-400" />
              )}
            </div>

            <div className="flex-1 min-w-[200px] space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isUploadingLogo}
                  onClick={() => logoInputRef.current?.click()}
                  className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-60"
                >
                  {isUploadingLogo ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ImagePlus className="h-3.5 w-3.5 brand-text" />
                  )}
                  <span>{isUploadingLogo ? 'Enviando...' : 'Enviar logotipo'}</span>
                </button>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </div>
              <input
                type="text"
                value={form.logoUrl}
                onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                placeholder="Ou informe a URL do logotipo (https://...)"
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Nome da loja *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Slogan / Subtítulo</label>
              <input
                type="text"
                value={form.slogan}
                onChange={(e) => setForm({ ...form, slogan: e.target.value })}
                placeholder="Ex.: Os melhores negócios da região"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>WhatsApp de vendas *</label>
              <input
                type="text"
                required
                value={form.whatsapp}
                onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                placeholder="Ex.: 91985931012"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Telefone alternativo</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="Ex.: (91) 3222-0000"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Instagram</label>
              <input
                type="text"
                value={form.instagram}
                onChange={(e) => setForm({ ...form, instagram: e.target.value })}
                placeholder="@sualoja"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Cor principal da vitrine</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={form.themeColor || getSegmentDefaultColor(store?.type)}
                  onChange={(e) => setForm({ ...form, themeColor: e.target.value })}
                  className="h-10 w-12 rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent cursor-pointer p-0.5 shrink-0"
                />
                <input
                  type="text"
                  value={form.themeColor}
                  onChange={(e) => setForm({ ...form, themeColor: e.target.value })}
                  className={`${inputCls} font-mono`}
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>Nome do responsável</label>
              <input
                type="text"
                value={form.ownerName}
                onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                placeholder="Ex.: Carlos Silva"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>
                {storeCfg.type === 'imovel' ? 'CRECI / CPF / CNPJ' : 'CPF / CNPJ'}
              </label>
              <input
                type="text"
                value={form.ownerDocument}
                onChange={(e) => setForm({ ...form, ownerDocument: e.target.value })}
                placeholder="00.000.000/0001-00"
                className={inputCls}
              />
            </div>
          </div>
        </section>

        {/* Endereço & Sobre */}
        <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card p-5 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Localização e Descrição
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label className={labelCls}>Endereço completo</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Av. Nazaré, 1200"
                className={inputCls}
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
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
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
                  className={`${inputCls} uppercase text-center px-2`}
                />
              </div>
            </div>
          </div>

          <div>
            <label className={labelCls}>Sobre a empresa</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Conte sobre sua loja, atendimento, garantia e diferenciais..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 brand-focus"
            />
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={isSaving || !storeId}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl brand-btn px-5 py-2.5 text-sm font-semibold transition-all disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              <span>{isSaving ? 'Salvando...' : 'Salvar configurações'}</span>
            </button>
          </div>
        </section>
      </form>

      {/* Notificações no Celular & Bateria */}
      <NotificationSettingsCard />

      {/* Segurança da Conta */}
      <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white inline-flex items-center gap-2">
              <span className="h-7 w-7 rounded-lg brand-badge inline-flex items-center justify-center shrink-0" aria-hidden="true">
                <KeyRound className="h-4 w-4" />
              </span>
              <span>Segurança da Conta</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              E-mail de acesso atual: <span className="font-mono text-slate-700 dark:text-slate-300">{user?.email || form.email}</span>
            </p>
          </div>

          <button
            type="button"
            disabled={isSendingReset || !(form.email || user?.email)}
            onClick={handlePasswordReset}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap disabled:opacity-60"
          >
            <KeyRound className="h-3.5 w-3.5 brand-text" />
            <span>{isSendingReset ? 'Enviando...' : 'Redefinir senha por e-mail'}</span>
          </button>
        </div>

        {resetMessage && (
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 px-3.5 py-2.5 text-xs text-emerald-900 dark:text-emerald-200">
            {resetMessage}
          </div>
        )}
      </section>
    </div>
  );
}
