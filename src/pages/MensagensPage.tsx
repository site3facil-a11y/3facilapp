import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Lock,
  Mail,
  MessageCircle,
  MessageSquare,
  Phone,
  Search,
  Send,
} from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { PaginationBar } from '../components/ui/PaginationBar';
import { getLeadStatusLabel } from '../config/storeModels';
import { useAuth } from '../context/AuthContext';
import { useViewport } from '../context/ViewportContext';
import { inboxApi, leadsApi } from '../services/api';
import type {
  InboxConversation,
  Lead,
  LeadMessage,
  MessageChannel,
  PaginationMeta,
} from '../types/api';
import { useBackHandler } from '../utils/androidBackStack';
import {
  buildWhatsAppUrl,
  formatDateTime,
  formatRelativeTime,
  getPublicStoreUrl,
} from '../utils/formatters';
import { usePullRefreshListener } from '../utils/pullRefresh';

interface MensagensPageProps {
  initialLeadId?: string | null;
  onConsumeInitialLead?: () => void;
  onOpenLeadInCrm?: (leadId: string) => void;
}

const CHANNEL_OPTIONS: Array<{
  id: MessageChannel;
  label: string;
  description: string;
}> = [
  { id: 'app', label: 'Mensagem (App)', description: 'Registro padrão no histórico' },
  { id: 'email', label: 'E-mail', description: 'Envia também por e-mail ao cliente' },
  {
    id: 'whatsapp_log',
    label: 'WhatsApp',
    description: 'Abre WhatsApp e registra contato',
  },
  {
    id: 'nota_interna',
    label: 'Nota interna',
    description: 'Visível apenas para o lojista',
  },
];

export function MensagensPage({
  initialLeadId,
  onConsumeInitialLead,
  onOpenLeadInCrm,
}: MensagensPageProps) {
  const { store, setUnreadMessages, refreshStoreOverview } = useAuth();
  const { isMobileLayout } = useViewport();

  const [threads, setThreads] = useState<InboxConversation[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [page, setPage] = useState(1);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');

  const [isLoadingInbox, setIsLoadingInbox] = useState(true);
  const [inboxError, setInboxError] = useState<unknown>(null);

  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(initialLeadId || null);
  const [activeLead, setActiveLead] = useState<Lead | null>(null);
  const [messages, setMessages] = useState<LeadMessage[]>([]);
  const [isLoadingThread, setIsLoadingThread] = useState(false);
  const [threadError, setThreadError] = useState<unknown>(null);

  const [channel, setChannel] = useState<MessageChannel>('app');
  const [subject, setSubject] = useState('');
  const [content, setContent] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sendFeedback, setSendFeedback] = useState<{
    type: 'success' | 'warning';
    text: string;
  } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const threadsRef = useRef<InboxConversation[]>(threads);
  threadsRef.current = threads;

  const fetchInbox = useCallback(async () => {
    setIsLoadingInbox(true);
    setInboxError(null);
    try {
      const res = await inboxApi.list({
        page,
        limit: 20,
        unreadOnly,
        q: query,
      });
      setThreads(res.items);
      setPagination(res.pagination);
    } catch (err) {
      setInboxError(err);
    } finally {
      setIsLoadingInbox(false);
    }
  }, [page, unreadOnly, query]);

  useEffect(() => {
    fetchInbox();
  }, [fetchInbox]);

  usePullRefreshListener(() => {
    fetchInbox();
  });

  useBackHandler(isMobileLayout && Boolean(selectedLeadId), () => setSelectedLeadId(null));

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

  const loadConversation = useCallback(
    async (leadId: string) => {
      setIsLoadingThread(true);
      setThreadError(null);
      setSendFeedback(null);

      try {
        const [msgs, leadDetail] = await Promise.all([
          leadsApi.getMessages(leadId),
          leadsApi.get(leadId).catch(() => null),
        ]);
        setMessages(msgs);
        if (leadDetail) {
          setActiveLead(leadDetail);
        } else {
          const matchedThread = threadsRef.current.find((t) => (t.leadId || t.id) === leadId);
          if (matchedThread) {
            setActiveLead({
              id: leadId,
              clientName: matchedThread.clientName,
              clientEmail: matchedThread.clientEmail,
              clientPhone: matchedThread.clientPhone,
              status: matchedThread.status,
              itemTitle: matchedThread.itemTitle,
              createdAt: matchedThread.lastMessageAt,
            });
          }
        }

        // Marca conversa como lida
        try {
          await leadsApi.markRead(leadId);
          let readDelta = 0;
          setThreads((prev) =>
            prev.map((t) => {
              if ((t.leadId || t.id) === leadId) {
                readDelta = t.unreadCount || 0;
                return { ...t, unreadCount: 0 };
              }
              return t;
            })
          );
          if (readDelta > 0) {
            setUnreadMessages((prev) => Math.max(0, prev - readDelta));
          }
        } catch {
          // Falha silenciosa ao marcar lida não bloqueia visualização do histórico
        }
      } catch (err) {
        setThreadError(err);
      } finally {
        setIsLoadingThread(false);
      }
    },
    [setUnreadMessages]
  );

  useEffect(() => {
    if (selectedLeadId) {
      loadConversation(selectedLeadId);
    } else {
      setActiveLead(null);
      setMessages([]);
    }
  }, [selectedLeadId, loadConversation]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function handleSend(e?: React.FormEvent, overrideChannel?: MessageChannel) {
    if (e) e.preventDefault();
    if (!selectedLeadId) return;
    const chosenChannel = overrideChannel ?? channel;
    const trimmed = content.trim();
    if (!trimmed) return;

    setIsSending(true);
    setThreadError(null);
    setSendFeedback(null);

    try {
      const created = await leadsApi.sendMessage(selectedLeadId, {
        content: trimmed,
        channel: chosenChannel,
        subject: chosenChannel === 'email' && subject.trim() ? subject.trim() : undefined,
      });

      setMessages((prev) => [...prev, created]);
      setContent('');
      if (chosenChannel === 'email') {
        setSubject('');
      }

      if (chosenChannel === 'email' && created.emailStatus) {
        if (created.emailStatus.sent) {
          setSendFeedback({
            type: 'success',
            text: 'E-mail enviado ao cliente e registrado no histórico.',
          });
        } else {
          setSendFeedback({
            type: 'warning',
            text:
              created.emailStatus.error ||
              'Mensagem salva no histórico, mas não foi possível entregar o e-mail.',
          });
        }
      } else if (chosenChannel === 'whatsapp_log') {
        setSendFeedback({
          type: 'success',
          text: 'Contato via WhatsApp registrado no histórico.',
        });
      } else if (chosenChannel === 'nota_interna') {
        setSendFeedback({
          type: 'success',
          text: 'Nota interna adicionada (visível apenas para sua loja).',
        });
      }

      // Atualiza preview na inbox
      setThreads((prev) =>
        prev.map((t) =>
          (t.leadId || t.id) === selectedLeadId
            ? {
                ...t,
                unreadCount: 0,
                lastMessagePreview: trimmed,
                lastMessageAt: created.createdAt || new Date().toISOString(),
                lastChannel: chosenChannel,
              }
            : t
        )
      );
      refreshStoreOverview();
    } catch (err) {
      setThreadError(err);
    } finally {
      setIsSending(false);
    }
  }

  const whatsAppHref = buildWhatsAppUrl(
    activeLead?.clientPhone,
    content.trim() || `Olá ${activeLead?.clientName || ''}, aqui é da ${store?.name || 'loja'} na 3Fácil.`
  );

  async function handleWhatsAppAction() {
    if (!selectedLeadId) return;
    const textToLog =
      content.trim() ||
      `Contato iniciado via WhatsApp com ${activeLead?.clientPhone || activeLead?.clientName || 'o cliente'}.`;

    setIsSending(true);
    setThreadError(null);
    setSendFeedback(null);
    try {
      const created = await leadsApi.sendMessage(selectedLeadId, {
        content: textToLog,
        channel: 'whatsapp_log',
      });
      setMessages((prev) => [...prev, created]);
      setContent('');
      setSendFeedback({
        type: 'success',
        text: 'Contato via WhatsApp registrado no histórico.',
      });
      setThreads((prev) =>
        prev.map((t) =>
          (t.leadId || t.id) === selectedLeadId
            ? {
                ...t,
                unreadCount: 0,
                lastMessagePreview: textToLog,
                lastMessageAt: created.createdAt || new Date().toISOString(),
                lastChannel: 'whatsapp_log',
              }
            : t
        )
      );
      refreshStoreOverview();
    } catch (err) {
      setThreadError(err);
    } finally {
      setIsSending(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Mensagens
          </h1>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            Caixa de entrada ordenada por última atividade com atendimento multicanal.
          </p>
        </div>
      </div>

      {inboxError !== null && <ErrorBanner error={inboxError} onRetry={fetchInbox} />}

      <div
        className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden grid grid-cols-1 ${
          isMobileLayout
            ? 'min-h-[540px]'
            : 'lg:grid-cols-12 min-h-[580px] lg:h-[calc(100vh-11rem)]'
        }`}
      >
        {/* Lista da Inbox */}
        <div
          className={`${
            isMobileLayout
              ? selectedLeadId
                ? 'hidden'
                : 'flex'
              : `lg:col-span-4 xl:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 ${
                  selectedLeadId ? 'hidden lg:flex' : 'flex'
                }`
          } flex-col min-h-0`}
        >
          <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Buscar cliente ou anúncio..."
                className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 pl-9 pr-3 py-1.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-600 dark:focus:border-blue-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setPage(1);
                  setUnreadOnly(false);
                }}
                className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                  !unreadOnly
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                Todas
              </button>
              <button
                type="button"
                onClick={() => {
                  setPage(1);
                  setUnreadOnly(true);
                }}
                className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                  unreadOnly
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                Não lidas
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {isLoadingInbox ? (
              <div className="p-4 space-y-3">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="space-y-2 animate-pulse py-2">
                    <div className="h-4 w-32 rounded bg-slate-200 dark:bg-slate-800" />
                    <div className="h-3 w-48 rounded bg-slate-200 dark:bg-slate-800" />
                  </div>
                ))}
              </div>
            ) : threads.length === 0 ? (
              <div className="px-5 py-12 text-center">
                <MessageSquare className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                  {unreadOnly ? 'Nenhuma conversa não lida' : 'Caixa de entrada vazia'}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {query
                    ? 'Nenhum contato corresponde à sua busca.'
                    : 'As conversas com clientes aparecerão aqui.'}
                </p>
              </div>
            ) : (
              threads.map((thread) => {
                const threadId = thread.leadId || thread.id;
                const isSelected = selectedLeadId === threadId;
                const hasUnread = thread.unreadCount > 0;
                return (
                  <button
                    key={threadId}
                    type="button"
                    onClick={() => setSelectedLeadId(threadId)}
                    className={`w-full text-left px-4 py-3.5 transition-colors flex flex-col gap-1 ${
                      isSelected
                        ? 'bg-blue-50/90 dark:bg-blue-950/50'
                        : hasUnread
                          ? 'bg-indigo-50/50 dark:bg-indigo-950/30 hover:bg-indigo-50 dark:hover:bg-indigo-950/50'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-sm truncate ${
                          hasUnread
                            ? 'font-bold text-slate-900 dark:text-white'
                            : 'font-semibold text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {thread.clientName}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                        {formatRelativeTime(thread.lastMessageAt)}
                      </span>
                    </div>

                    {thread.itemTitle && (
                      <p className="text-xs text-blue-600 dark:text-blue-400 font-medium truncate">
                        {thread.itemTitle}
                      </p>
                    )}

                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <p
                        className={`text-xs truncate ${
                          hasUnread ? 'text-slate-900 dark:text-slate-100 font-medium' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {thread.lastMessagePreview || 'Sem mensagens ainda'}
                      </p>
                      {hasUnread && (
                        <span className="inline-flex min-w-[20px] h-5 items-center justify-center rounded-md bg-blue-600 px-1.5 text-[11px] font-semibold text-white tabular-nums shrink-0">
                          {thread.unreadCount}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {!isLoadingInbox && threads.length > 0 && (
            <div className="px-3.5 pb-3.5 bg-white dark:bg-slate-900">
              <PaginationBar pagination={pagination} onPageChange={(p) => setPage(p)} />
            </div>
          )}
        </div>

        {/* Painel da Conversa */}
        <div
          className={`${
            isMobileLayout
              ? selectedLeadId
                ? 'flex'
                : 'hidden'
              : `lg:col-span-8 xl:col-span-8 ${selectedLeadId ? 'flex' : 'hidden lg:flex'}`
          } flex-col min-h-0 bg-slate-50/40 dark:bg-slate-950/40`}
        >
          {!selectedLeadId ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <MessageSquare className="h-10 w-10 text-slate-300 dark:text-slate-600" aria-hidden="true" />
              <h2 className="mt-3 font-display text-base font-semibold text-slate-800 dark:text-slate-200">
                Selecione uma conversa
              </h2>
              <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                Escolha um cliente na lista ao lado para ler o histórico, responder por App ou
                E-mail, abrir WhatsApp ou registrar notas internas.
              </p>
            </div>
          ) : (
            <>
              {/* Cabeçalho da conversa */}
              <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setSelectedLeadId(null)}
                    aria-label="Voltar para caixa de entrada"
                    className={`${
                      isMobileLayout ? '' : 'lg:hidden'
                    } min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0`}
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>

                  <div className="min-w-0">
                    <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white truncate">
                      {activeLead?.clientName || 'Carregando cliente...'}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {activeLead?.status && getLeadStatusLabel(store?.type, activeLead.status)}
                      {activeLead?.itemTitle && (
                        <>
                          <span className="mx-1.5 text-slate-300 dark:text-slate-700" aria-hidden="true">
                            ·
                          </span>
                          <span>{activeLead.itemTitle}</span>
                        </>
                      )}
                      {activeLead?.clientPhone && (
                        <>
                          <span className="mx-1.5 text-slate-300 dark:text-slate-700" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-mono">{activeLead.clientPhone}</span>
                        </>
                      )}
                      {activeLead?.clientEmail && (
                        <>
                          <span className="mx-1.5 text-slate-300 dark:text-slate-700" aria-hidden="true">
                            ·
                          </span>
                          <span>{activeLead.clientEmail}</span>
                        </>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {whatsAppHref && (
                    <a
                      href={whatsAppHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        handleWhatsAppAction();
                      }}
                      className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 px-3 py-1.5 text-xs font-medium text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors whitespace-nowrap"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      <span>WhatsApp</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {onOpenLeadInCrm && (
                    <button
                      type="button"
                      onClick={() => onOpenLeadInCrm(selectedLeadId)}
                      className="min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
                    >
                      Ver no CRM
                    </button>
                  )}
                </div>
              </div>

              {threadError !== null && (
                <div className="p-4 pb-0">
                  <ErrorBanner error={threadError} onDismiss={() => setThreadError(null)} />
                </div>
              )}

              {sendFeedback && (
                <div
                  className={`mx-4 mt-3 rounded-xl border px-3.5 py-2.5 text-xs font-medium flex items-center gap-2 ${
                    sendFeedback.type === 'success'
                      ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200'
                      : 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{sendFeedback.text}</span>
                </div>
              )}

              {/* Histórico de mensagens */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {isLoadingThread ? (
                  <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                    Carregando histórico de mensagens...
                  </div>
                ) : messages.length === 0 ? (
                  <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                    Nenhuma mensagem registrada nesta conversa ainda.
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isInbound =
                      msg.isFromClient === true ||
                      msg.senderType === 'client' ||
                      msg.direction === 'inbound';
                    const isNote = msg.channel === 'nota_interna';
                    const isWhatsApp = msg.channel === 'whatsapp_log';
                    const isEmail = msg.channel === 'email';

                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${
                          isInbound ? 'items-start' : 'items-end'
                        }`}
                      >
                        <div
                          className={`max-w-[88%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm border ${
                            isNote
                              ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800 text-amber-950 dark:text-amber-100'
                              : isInbound
                                ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100'
                                : 'bg-blue-600 border-blue-600 text-white'
                          }`}
                        >
                          <div
                            className={`mb-1 flex items-center gap-1.5 text-[11px] font-medium ${
                              isNote
                                ? 'text-amber-800 dark:text-amber-300'
                                : isInbound
                                  ? 'text-slate-500 dark:text-slate-400'
                                  : 'text-blue-100'
                            }`}
                          >
                            {isNote && (
                              <>
                                <Lock className="h-3 w-3" />
                                <span>Nota interna (somente lojista)</span>
                              </>
                            )}
                            {isEmail && (
                              <>
                                <Mail className="h-3 w-3" />
                                <span>
                                  E-mail{msg.subject ? ` · ${msg.subject}` : ''}
                                </span>
                              </>
                            )}
                            {isWhatsApp && (
                              <>
                                <MessageCircle className="h-3 w-3" />
                                <span>Registro de WhatsApp</span>
                              </>
                            )}
                            {!isNote && !isEmail && !isWhatsApp && (
                              <span>{isInbound ? activeLead?.clientName || 'Cliente' : 'Loja (App)'}</span>
                            )}
                          </div>

                          <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>

                          <div
                            className={`mt-1.5 text-[10px] tabular-nums ${
                              isNote
                                ? 'text-amber-700 dark:text-amber-400'
                                : isInbound
                                  ? 'text-slate-400 dark:text-slate-500'
                                  : 'text-blue-100/90'
                            }`}
                          >
                            {formatDateTime(msg.createdAt)}
                            {isEmail && msg.emailStatus && (
                              <span className="ml-2">
                                · {msg.emailStatus.sent ? 'E-mail enviado' : 'Falha no envio do e-mail'}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Composer */}
              <form
                onSubmit={(e) => handleSend(e)}
                className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 p-3.5 sm:p-4 space-y-3"
              >
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {CHANNEL_OPTIONS.map((opt) => {
                    const active = channel === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setChannel(opt.id)}
                        className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? opt.id === 'nota_interna'
                              ? 'bg-amber-600 text-white'
                              : 'bg-blue-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {channel === 'email' && (
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Assunto do e-mail (opcional)"
                    className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 px-3 py-1.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-600 dark:focus:border-blue-500 focus:outline-none"
                  />
                )}

                {channel !== 'nota_interna' && (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    {(() => {
                      const clientFirst = (activeLead?.clientName || '').trim().split(/\s+/)[0] || '';
                      const storeLabel = store?.name || 'nossa loja';
                      const storeLink = getPublicStoreUrl(store?.slug);
                      const addressParts = [store?.address, store?.neighborhood, store?.city]
                        .filter(Boolean)
                        .join(', ');
                      const templates: Array<{ label: string; text: string }> = [
                        {
                          label: 'Saudação',
                          text: `Olá${clientFirst ? `, ${clientFirst}` : ''}! Obrigado por entrar em contato com ${storeLabel}. Como posso te ajudar hoje?`,
                        },
                        {
                          label: 'Disponível',
                          text: 'Sim, está disponível! Posso separar para você ou tirar alguma dúvida?',
                        },
                        ...(addressParts
                          ? [
                              {
                                label: 'Endereço',
                                text: `Nosso endereço é: ${addressParts}. Será um prazer receber você!`,
                              },
                            ]
                          : []),
                        ...(storeLink
                          ? [
                              {
                                label: 'Vitrine',
                                text: `Você pode ver todas as opções e fotos atualizadas no nosso catálogo: ${storeLink}`,
                              },
                            ]
                          : []),
                        {
                          label: 'Agradecer',
                          text: 'Obrigado pelo retorno! Qualquer dúvida estou por aqui.',
                        },
                      ];
                      return templates.map((tpl) => (
                        <button
                          key={tpl.label}
                          type="button"
                          onClick={() =>
                            setContent((prev) => (prev.trim() ? `${prev.trim()} ${tpl.text}` : tpl.text))
                          }
                          className="min-h-[30px] rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:border-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors whitespace-nowrap shrink-0"
                        >
                          {tpl.label}
                        </button>
                      ));
                    })()}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <textarea
                    rows={2}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder={
                      channel === 'nota_interna'
                        ? 'Escreva uma anotação interna visível apenas para sua loja...'
                        : channel === 'email'
                          ? 'Escreva a mensagem que será enviada por e-mail ao cliente...'
                          : channel === 'whatsapp_log'
                            ? 'Resumo do contato feito pelo WhatsApp...'
                            : 'Digite sua resposta para o cliente...'
                    }
                    className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-600 dark:focus:border-blue-500 focus:outline-none resize-none"
                  />

                  <div className="flex sm:flex-col justify-end gap-2 shrink-0">
                    {channel === 'whatsapp_log' && whatsAppHref ? (
                      <a
                        href={whatsAppHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          handleWhatsAppAction();
                        }}
                        className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors whitespace-nowrap"
                      >
                        <Phone className="h-4 w-4" />
                        <span>Abrir WhatsApp e Registrar</span>
                      </a>
                    ) : (
                      <button
                        type="submit"
                        disabled={isSending || !content.trim()}
                        className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap disabled:opacity-50 ${
                          channel === 'nota_interna'
                            ? 'bg-amber-600 hover:bg-amber-700'
                            : 'bg-blue-600 hover:bg-blue-700'
                        }`}
                      >
                        <Send className="h-4 w-4" />
                        <span>{isSending ? 'Enviando...' : 'Enviar'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
