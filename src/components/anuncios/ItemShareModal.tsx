import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Layers,
  LayoutTemplate,
  Loader2,
  Share2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { CatalogItem, StoreInfo, StoreType } from '../../types/api';
import { useBackHandler } from '../../utils/androidBackStack';
import { buildItemShareText, resolveMediaUrl } from '../../utils/formatters';
import {
  blobToBase64,
  buildItemShareDetails,
  generateItemShareCard,
  type GeneratedShareCard,
  type ShareCardTemplate,
} from '../../utils/shareCardGenerator';

interface ItemShareModalProps {
  open: boolean;
  item: CatalogItem;
  store: StoreInfo | null;
  storeType: StoreType;
  priceText: string;
  itemUrl: string;
  onClose: () => void;
}

export function ItemShareModal({
  open,
  item,
  store,
  storeType,
  priceText,
  itemUrl,
  onClose,
}: ItemShareModalProps) {
  const details = useMemo(() => buildItemShareDetails(item, storeType), [item, storeType]);
  const photoUrls = useMemo(
    () => (item.images || []).map((img) => resolveMediaUrl(img)).filter(Boolean),
    [item.images]
  );

  const [card, setCard] = useState<GeneratedShareCard | null>(null);
  const [template, setTemplate] = useState<ShareCardTemplate>('arte_completa');
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [shareText, setShareText] = useState('');
  const [copied, setCopied] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isSharing, setIsSharing] = useState(false);

  useBackHandler(open, onClose);

  useEffect(() => {
    if (!open) return;
    const defaultTemplate: ShareCardTemplate =
      (storeType === 'veiculo' || storeType === 'imovel') && photoUrls.length >= 2
        ? 'montagem_3fotos'
        : 'arte_completa';

    setSelectedImageIdx(0);
    setTemplate(defaultTemplate);
    setCopied(false);
    setStatusMessage(null);
    setShareText(
      buildItemShareText({
        title: item.title,
        priceText,
        storeName: store?.name,
        storeType,
        itemUrl,
        description: item.description,
        conditionText: details.conditionText,
        highlights: details.differentials,
      })
    );
  }, [open, item, store, storeType, priceText, itemUrl, details, photoUrls.length]);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    let createdUrl: string | null = null;
    setIsGenerating(true);

    const rawLogo = store?.logoUrl || store?.logo || null;

    generateItemShareCard({
      title: item.title,
      priceText,
      storeName: store?.name || '3Fácil',
      storeSlug: store?.slug,
      storeLogoUrl: rawLogo ? resolveMediaUrl(rawLogo) : null,
      storeWhatsApp: store?.whatsapp || store?.phone || null,
      imageUrls: photoUrls,
      selectedImageIdx,
      details,
      accentColor: store?.themeColor,
      template,
    })
      .then((result) => {
        if (cancelled) {
          URL.revokeObjectURL(result.previewUrl);
          return;
        }
        createdUrl = result.previewUrl;
        setCard(result);
      })
      .catch(() => {
        if (!cancelled) setCard(null);
      })
      .finally(() => {
        if (!cancelled) setIsGenerating(false);
      });

    return () => {
      cancelled = true;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
      setCard(null);
    };
  }, [open, item.title, store, priceText, photoUrls, selectedImageIdx, details, template]);

  if (!open) return null;

  const whatsappTextUrl = `https://wa.me/?text=${encodeURIComponent(shareText.trim())}`;

  async function handleCopyText() {
    try {
      await navigator.clipboard.writeText(shareText.trim());
      setCopied(true);
      setStatusMessage('Legenda copiada para colar no WhatsApp.');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setStatusMessage('Não foi possível copiar automaticamente.');
    }
  }

  function handleDownloadCard() {
    if (!card) return;
    const link = document.createElement('a');
    link.href = card.previewUrl;
    link.download = card.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setStatusMessage('Arte 9:16 salva! Agora é só postar no Status, grupos ou contatos.');
  }

  async function handleShareWithImage() {
    if (!card) return;
    setIsSharing(true);
    setStatusMessage(null);

    try {
      // On Android (Capacitor), write PNG to cache and share via native Android share sheet.
      if (Capacitor.isNativePlatform()) {
        const base64Data = await blobToBase64(card.blob);
        const saved = await Filesystem.writeFile({
          path: card.fileName,
          data: base64Data,
          directory: Directory.Cache,
          recursive: true,
        });
        await Share.share({
          title: item.title,
          text: shareText.trim(),
          files: [saved.uri],
          dialogTitle: 'Post para WhatsApp',
        });
        setStatusMessage('Compartilhamento aberto com a arte 9:16 e a legenda!');
        return;
      }

      const file = new File([card.blob], card.fileName, { type: 'image/png' });
      const nav = navigator as Navigator & {
        canShare?: (data?: ShareData) => boolean;
      };
      if (typeof navigator.share === 'function' && (!nav.canShare || nav.canShare({ files: [file] }))) {
        await navigator.share({
          files: [file],
          title: item.title,
          text: shareText.trim(),
        });
        setStatusMessage('Pronto! Selecione o WhatsApp para publicar com foto e legenda.');
      } else {
        handleDownloadCard();
        await navigator.clipboard.writeText(shareText.trim()).catch(() => undefined);
        setStatusMessage('Imagem baixada e legenda copiada! Envie ambos no WhatsApp.');
      }
    } catch (err) {
      if (err instanceof Error && (err.name === 'AbortError' || /cancel/i.test(err.message))) {
        return;
      }
      handleDownloadCard();
      setStatusMessage('Imagem baixada! Envie a arte junto com a legenda no WhatsApp.');
    } finally {
      setIsSharing(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/70 dark:bg-slate-950/85 backdrop-blur-xs p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Post para WhatsApp"
    >
      <div className="w-full max-w-lg max-h-[92vh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-4 py-3">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Post para WhatsApp
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Arte vertical 9:16 (1080×1920) com dados reais do anúncio.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar Post para WhatsApp"
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
          {/* Template switcher */}
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
            {([
              { id: 'arte_completa', label: 'Arte completa', Icon: LayoutTemplate },
              { id: 'montagem_3fotos', label: '3 fotos empilhadas', Icon: Layers },
            ] as const).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTemplate(id)}
                className={`min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  template === id
                    ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {/* 9:16 Art Preview */}
          <div className="mx-auto h-[310px] sm:h-[340px] max-w-full aspect-[9/16] overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-900 flex items-center justify-center shadow-md">
            {isGenerating ? (
              <div className="flex flex-col items-center gap-2 text-slate-300 px-3 text-center">
                <Loader2 className="h-6 w-6 animate-spin text-blue-400" />
                <span className="text-xs">Gerando arte 9:16...</span>
              </div>
            ) : card ? (
              <img
                src={card.previewUrl}
                alt={`Arte 9:16 de ${item.title}`}
                className="h-full w-full object-contain"
              />
            ) : (
              <span className="text-xs text-slate-400 px-3 text-center">
                Não foi possível gerar a arte agora.
              </span>
            )}
          </div>

          {/* Subtle note when montage has fewer than 3 registered photos */}
          {template === 'montagem_3fotos' && photoUrls.length < 3 && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
              {photoUrls.length === 0
                ? 'Este item ainda não possui fotos cadastradas; a arte usa apenas os dados e cores da loja.'
                : photoUrls.length === 1
                  ? 'Este item tem 1 foto cadastrada. Adicione mais fotos no anúncio para preencher os 3 quadros.'
                  : 'Este item tem 2 fotos cadastradas. A montagem se ajusta automaticamente às fotos disponíveis.'}
            </p>
          )}

          {/* Multi-photo selector for Arte completa */}
          {template === 'arte_completa' && (item.images?.length ?? 0) > 1 && (
            <div className="space-y-1">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Escolher foto principal da arte
              </p>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {item.images!.map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    className={`h-12 w-12 rounded-lg overflow-hidden border-2 shrink-0 transition-opacity ${
                      idx === selectedImageIdx
                        ? 'border-blue-600 dark:border-blue-400 opacity-100'
                        : 'border-transparent opacity-65 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={resolveMediaUrl(img)}
                      alt={`Foto ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}

          {card && card.loadedPhotosCount === 0 && (item.images?.length ?? 0) > 0 && (
            <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-xl px-3 py-2">
              A foto externa não permitiu incorporar na arte automaticamente, então montamos o card com as cores e dados reais da loja.
            </p>
          )}

          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="share-caption-input"
                className="text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                Legenda automática (editável)
              </label>
              <button
                type="button"
                onClick={handleCopyText}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Copiado' : 'Copiar legenda'}</span>
              </button>
            </div>
            <textarea
              id="share-caption-input"
              rows={5}
              value={shareText}
              onChange={(e) => setShareText(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>

          {statusMessage && (
            <p className="text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 rounded-xl px-3 py-2">
              {statusMessage}
            </p>
          )}
        </div>

        <div className="border-t border-slate-200 dark:border-slate-800 px-4 py-3 bg-slate-50 dark:bg-slate-950/60 flex flex-col gap-2">
          <button
            type="button"
            disabled={!card || isGenerating || isSharing}
            onClick={handleShareWithImage}
            className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            {isSharing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Share2 className="h-4 w-4" />
            )}
            <span>Compartilhar no WhatsApp</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={!card || isGenerating}
              onClick={handleDownloadCard}
              className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Baixar arte 9:16</span>
            </button>

            <a
              href={whatsappTextUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 px-3 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 whitespace-nowrap"
            >
              <span>Enviar só texto</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
