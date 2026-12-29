import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { LeadStatus } from '../../types/api';
import {
  markAssistantWelcomeSeen,
  readAssistantWelcomeSeen,
  type AssistantSummary,
} from '../../utils/assistantSummary';

interface AssistantStripProps {
  storeId?: string | null;
  storeName?: string | null;
  summary: AssistantSummary;
  isLoading: boolean;
  hasData: boolean;
  onOpenCrmStage: (stage: LeadStatus | '') => void;
}

const WELCOME_HIGHLIGHTS = [
  {
    title: 'Vitrine com link',
    detail: 'endereço público da loja pronto para compartilhar com clientes.',
  },
  {
    title: 'Quadro de etapas qualificado',
    detail: 'CRM organizado com as etapas reais do seu segmento.',
  },
  {
    title: 'Aviso de nova proposta',
    detail: 'notificação no celular na hora, mesmo com o app fechado.',
  },
  {
    title: 'Arte pronta',
    detail: 'imagem pronta para divulgar seus anúncios no WhatsApp e redes.',
  },
  {
    title: 'Anúncios mais procurados',
    detail: 'catálogo e destaques organizados para acompanhar o interesse.',
  },
  {
    title: 'Três canais',
    detail: 'tudo sincronizado para você atender no desktop, na web e no app.',
  },
] as const;

export function AssistantStrip({
  storeId,
  storeName,
  summary,
  isLoading,
  hasData,
  onOpenCrmStage,
}: AssistantStripProps) {
  const [welcomeSeen, setWelcomeSeen] = useState<boolean>(() =>
    readAssistantWelcomeSeen(storeId)
  );

  useEffect(() => {
    setWelcomeSeen(readAssistantWelcomeSeen(storeId));
  }, [storeId]);

  function handleAcknowledgeWelcome() {
    markAssistantWelcomeSeen(storeId);
    setWelcomeSeen(true);
  }

  function handleWelcomeOpenCrm() {
    markAssistantWelcomeSeen(storeId);
    setWelcomeSeen(true);
    onOpenCrmStage(summary.primaryStage);
  }

  if (!welcomeSeen) {
    return (
      <section
        aria-label="Boas-vindas do assistente do lojista"
        className="rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card p-4 sm:p-5 space-y-3.5"
      >
        <div className="flex items-end sm:items-center gap-3.5">
          <img
            src="/atendente-virtual-3facil.png"
            alt="Atendente virtual da 3Fácil"
            className="h-16 w-16 sm:h-20 sm:w-20 object-contain object-bottom shrink-0 select-none bg-transparent"
            draggable={false}
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm sm:text-base font-semibold leading-snug text-slate-900 dark:text-white">
              Olá{storeName ? `, ${storeName}` : ''}! Sou seu atendente virtual da 3Fácil.
            </p>
            <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Bem-vindo ao painel de {summary.storeLabel}. Por aqui você acompanha tudo o que já
              funciona no site:
            </p>
          </div>
        </div>

        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 border-t border-slate-200/70 dark:border-slate-800 pt-3 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
          {WELCOME_HIGHLIGHTS.map((item) => (
            <li key={item.title} className="min-w-0">
              <span className="font-semibold text-slate-900 dark:text-white">{item.title}:</span>{' '}
              <span>{item.detail}</span>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          {hasData && !summary.allCaughtUp ? (
            <button
              type="button"
              onClick={handleWelcomeOpenCrm}
              className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold brand-text hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <span>{summary.primaryActionLabel}</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </button>
          ) : (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Resumo diário pronto na tela inicial.
            </span>
          )}

          <button
            type="button"
            onClick={handleAcknowledgeWelcome}
            className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl brand-btn px-4 py-2 text-xs font-semibold transition-all ml-auto"
          >
            <span>Entendi, ver resumo do dia</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Assistente do lojista"
      className="rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card px-3.5 pt-2.5 pb-2.5 sm:px-5 sm:py-3"
    >
      {isLoading && !hasData ? (
        <div className="flex items-center gap-3.5" aria-busy="true">
          <img
            src="/atendente-virtual-3facil.png"
            alt="Atendente virtual da 3Fácil"
            className="h-14 w-14 sm:h-16 sm:w-16 object-contain object-bottom shrink-0 select-none bg-transparent"
            draggable={false}
          />
          <div className="min-w-0 flex-1 space-y-2 py-1">
            <div className="h-3.5 w-3/4 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
            <div className="h-3 w-1/2 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
          </div>
        </div>
      ) : (
        <div className="flex items-end sm:items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => onOpenCrmStage(summary.primaryStage)}
            aria-label={summary.primaryActionLabel}
            className="shrink-0 bg-transparent p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 rounded-xl"
          >
            <img
              src="/atendente-virtual-3facil.png"
              alt="Atendente virtual da 3Fácil"
              className="h-14 w-14 sm:h-16 sm:w-16 object-contain object-bottom shrink-0 select-none bg-transparent"
              draggable={false}
            />
          </button>

          <div className="min-w-0 flex-1 space-y-2">
            <button
              type="button"
              onClick={() => onOpenCrmStage(summary.primaryStage)}
              className="w-full text-left group flex items-start justify-between gap-2 focus-visible:outline-none"
            >
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-medium leading-snug text-slate-800 dark:text-slate-100">
                  {summary.allCaughtUp && (
                    <CheckCircle2
                      className="inline-block h-3.5 w-3.5 mr-1.5 -mt-0.5 text-emerald-600 dark:text-emerald-400"
                      aria-hidden="true"
                    />
                  )}
                  <span>{summary.headline}</span>
                </p>
                {summary.actions.length <= 1 && (
                  <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold brand-text group-hover:underline">
                    <span>{summary.primaryActionLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                  </span>
                )}
              </div>
              {summary.actions.length > 1 && (
                <ArrowRight
                  className="h-4 w-4 shrink-0 mt-0.5 brand-text opacity-80 group-hover:translate-x-0.5 transition-transform"
                  aria-hidden="true"
                />
              )}
            </button>

            {summary.actions.length > 1 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {summary.actions.map((action) => (
                  <button
                    key={action.key}
                    type="button"
                    onClick={() => onOpenCrmStage(action.stage)}
                    className="min-h-[36px] inline-flex items-center gap-1 rounded-lg brand-badge px-2.5 py-1 text-xs font-semibold hover:brightness-95 dark:hover:brightness-110 transition-all whitespace-nowrap"
                  >
                    <span>{action.chipLabel}</span>
                    <ArrowRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
