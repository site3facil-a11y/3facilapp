import {
  Archive,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  History,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Trash2,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import {
  PREFERRED_PERIOD_OPTIONS,
  SERVICE_LOCATION_OPTIONS,
  formatAppointmentStatus,
  formatPaymentMethod,
  formatPreferredPeriod,
  formatServiceLocation,
  getLeadStatusLabel,
  getStoreConfig,
} from '../../config/storeModels';
import { useAuth } from '../../context/AuthContext';
import { leadsApi } from '../../services/api';
import type { Lead, LeadMessage, LeadStatus, StoreType } from '../../types/api';
import {
  buildAppointmentWhatsAppUrl,
  buildWhatsAppUrl,
  formatCurrency,
  formatDateTime,
  formatIsoDateBr,
} from '../../utils/formatters';
import { useBackHandler } from '../../utils/androidBackStack';
import { ErrorBanner } from '../ui/ErrorBanner';

interface LeadDetailDrawerProps {
  leadId: string | null;
  storeType: StoreType;
  onClose: () => void;
  onUpdated: () => void;
  onRequestDelete: (lead: Lead) => void;
  onOpenMessages: (leadId: string) => void;
}

export function LeadDetailDrawer({
  leadId,
  storeType,
  onClose,
  onUpdated,
  onRequestDelete,
  onOpenMessages,
}: LeadDetailDrawerProps) {
  const { store } = useAuth();
  const storeCfg = getStoreConfig(storeType);
  const [lead, setLead] = useState<Lead | null>(null);
  const [messages, setMessages] = useState<LeadMessage[]>([]);
  const [status, setStatus] = useState<LeadStatus>('novo');
  const [notes, setNotes] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [isHistoryExpanded, setIsHistoryExpanded] = useState(false);

  // Agendamento (Serviço / Visita)
  const [showReschedule, setShowReschedule] = useState(false);
  const [schedDate, setSchedDate] = useState('');
  const [schedPeriod, setSchedPeriod] = useState('manha');
  const [schedTime, setSchedTime] = useState('');
  const [schedLocation, setSchedLocation] = useState('estabelecimento');
  const [schedNote, setSchedNote] = useState('');
  const [notifyEmail, setNotifyEmail] = useState(true);
  const [isSavingSchedule, setIsSavingSchedule] = useState(false);
  const [scheduleWhatsAppUrl, setScheduleWhatsAppUrl] = useState<string | null>(null);

  useBackHandler(Boolean(leadId), onClose);

  useEffect(() => {
    if (!leadId) return;
    let active = true;
    setIsLoading(true);
    setError(null);
    setSavedNotice(null);
    setShowReschedule(false);
    setScheduleWhatsAppUrl(null);
    setIsHistoryExpanded(false);

    Promise.all([
      leadsApi.get(leadId),
      leadsApi.getMessages(leadId).catch(() => []),
    ])
      .then(([leadRes, msgsRes]) => {
        if (!active) return;
        setLead(leadRes);
        setStatus(leadRes.status);
        setNotes(leadRes.notes || '');
        setSchedDate(leadRes.preferredDate || new Date().toISOString().split('T')[0]);
        setSchedPeriod(leadRes.preferredPeriod || 'manha');
        setSchedTime(leadRes.preferredTime || '');
        setSchedLocation(leadRes.serviceLocationType || 'estabelecimento');
        setSchedNote(leadRes.appointmentNote || '');
        const hasRealEmail = Boolean(
          leadRes.clientEmail && !leadRes.clientEmail.endsWith('@cliente.3facil.com')
        );
        setNotifyEmail(hasRealEmail);

        if (Array.isArray(leadRes.messages) && leadRes.messages.length > 0) {
          setMessages(leadRes.messages);
        } else {
          setMessages(msgsRes);
        }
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
  }, [leadId]);

  if (!leadId) return null;

  const canSendEmail = Boolean(
    lead?.clientEmail && !lead.clientEmail.endsWith('@cliente.3facil.com')
  );

  async function handleSave(e: React.FormEvent, nextStatusOverride?: LeadStatus) {
    e.preventDefault();
    if (!leadId) return;
    setIsSaving(true);
    setError(null);
    setSavedNotice(null);
    const targetStatus = nextStatusOverride ?? status;
    try {
      const updated = await leadsApi.update(leadId, {
        status: targetStatus,
        notes,
      });
      setLead((prev) => (prev ? { ...prev, ...updated } : updated));
      setStatus(updated.status);
      setNotes(updated.notes || '');
      setSavedNotice('Alterações salvas no CRM.');
      onUpdated();
    } catch (err) {
      setError(err);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleConfirmAppointment() {
    if (!leadId || !lead) return;
    setIsSavingSchedule(true);
    setError(null);
    setSavedNotice(null);
    try {
      const payload = {
        status: 'em_contato' as LeadStatus,
        appointmentStatus: 'confirmado' as const,
        preferredDate: lead.preferredDate || schedDate || undefined,
        preferredPeriod: lead.preferredPeriod || schedPeriod || undefined,
        preferredTime: lead.preferredTime || undefined,
        serviceLocationType: lead.serviceLocationType || schedLocation || undefined,
        appointmentNote: lead.appointmentNote || undefined,
        notifyEmail: canSendEmail,
      };
      const updated = await leadsApi.update(leadId, payload);
      const merged = { ...lead, ...payload, ...updated, status: 'em_contato' as LeadStatus };
      setLead(merged);
      setStatus(merged.status);
      setShowReschedule(false);
      setScheduleWhatsAppUrl(
        buildAppointmentWhatsAppUrl(merged, store?.name || 'Nossa Loja', 'confirmado')
      );
      setSavedNotice(
        `Agendamento confirmado!${updated.emailSent ? ' O cliente também recebeu confirmação por e-mail.' : ''}`
      );
      onUpdated();
    } catch (err) {
      setError(err);
    } finally {
      setIsSavingSchedule(false);
    }
  }

  async function handleRescheduleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!leadId || !lead) return;
    if (!schedDate.trim()) return;
    setIsSavingSchedule(true);
    setError(null);
    setSavedNotice(null);
    try {
      const payload = {
        status: 'em_contato' as LeadStatus,
        appointmentStatus: 'reagendado' as const,
        preferredDate: schedDate.trim(),
        preferredPeriod: schedPeriod,
        preferredTime: schedTime.trim() || undefined,
        serviceLocationType: schedLocation,
        appointmentNote: schedNote.trim() || undefined,
        notifyEmail: notifyEmail && canSendEmail,
      };
      const updated = await leadsApi.update(leadId, payload);
      const merged = { ...lead, ...payload, ...updated, status: 'em_contato' as LeadStatus };
      setLead(merged);
      setStatus(merged.status);
      setShowReschedule(false);
      setScheduleWhatsAppUrl(
        buildAppointmentWhatsAppUrl(merged, store?.name || 'Nossa Loja', 'reagendado')
      );
      setSavedNotice(
        `Novo horário salvo!${updated.emailSent ? ' O cliente foi notificado por e-mail.' : ''}`
      );
      onUpdated();
    } catch (err) {
      setError(err);
    } finally {
      setIsSavingSchedule(false);
    }
  }

  const whatsAppUrl = buildWhatsAppUrl(
    lead?.clientPhone,
    `Olá ${lead?.clientName || ''}, sobre seu interesse em ${lead?.itemTitle || lead?.item?.title || 'nosso anúncio'}.`
  );

  const stageOptions: Array<{ value: LeadStatus; label: string }> = [
    ...storeCfg.funnelStages.map((s) => ({ value: s.status, label: s.label })),
    { value: 'arquivado', label: 'Arquivado' },
  ];

  const leadValue = lead?.proposalValue ?? lead?.estimatedValue ?? lead?.value ?? lead?.itemPrice ?? lead?.item?.price;

  const normalizeText = (value?: string | null) =>
    (value ?? '').replace(/\s+/g, ' ').trim().toLowerCase();

  const normalizedClientMessage = normalizeText(lead?.clientMessage);
  const isClientMessageInHistory = Boolean(
    normalizedClientMessage &&
      messages.some((msg) => normalizeText(msg.content) === normalizedClientMessage)
  );
  const isSingleInitialContactOnly =
    messages.length === 1 &&
    isClientMessageInHistory &&
    normalizeText(messages[0]?.content) === normalizedClientMessage;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lead-drawer-title"
    >
      <div className="w-full max-w-xl brand-card h-full flex flex-col shadow-2xl border-l border-slate-200/80 dark:border-slate-800">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 px-5 py-4 pt-safe">
          <div className="min-w-0">
            <h2
              id="lead-drawer-title"
              className="font-display text-lg font-semibold text-slate-900 dark:text-white truncate"
            >
              {lead?.clientName || 'Detalhes do Lead'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              {lead
                ? `${getLeadStatusLabel(storeType, lead.status)} · Criado em ${formatDateTime(lead.createdAt)}`
                : 'Carregando informações'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar detalhes do lead"
            className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6 pb-safe">
          {error !== null && <ErrorBanner error={error} onDismiss={() => setError(null)} />}

          {savedNotice && (
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 px-3.5 py-2.5 text-xs font-medium text-emerald-900 dark:text-emerald-200 space-y-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>{savedNotice}</span>
              </div>
              {scheduleWhatsAppUrl && (
                <a
                  href={scheduleWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
                >
                  <Phone className="h-3.5 w-3.5" />
                  <span>Avisar cliente no WhatsApp</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          )}

          {isLoading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-slate-500 dark:text-slate-400">
              <Loader2 className="h-5 w-5 animate-spin brand-text" />
              <span className="text-sm">Carregando ficha do lead...</span>
            </div>
          ) : lead ? (
            <>
              {/* Contato e Item */}
              <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card-strong p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Item de interesse</p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {lead.itemTitle || lead.item?.title || 'Contato geral da loja'}
                    </p>
                  </div>
                  {leadValue !== undefined && leadValue !== null && (
                    <div className="text-right">
                      <p className="text-xs text-slate-500 dark:text-slate-400">Valor estimado</p>
                      <p className="font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                        {formatCurrency(leadValue)}
                      </p>
                    </div>
                  )}
                </div>

                {lead.clientMessage && !isClientMessageInHistory && (
                  <p className="text-xs text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900/70 rounded-xl border border-slate-200/80 dark:border-slate-700/70 px-3 py-2 leading-relaxed">
                    "{lead.clientMessage}"
                  </p>
                )}

                <div className="border-t border-slate-200 dark:border-slate-700 pt-3 flex flex-wrap gap-3 text-xs text-slate-700 dark:text-slate-300">
                  {lead.clientPhone && (
                    <span className="inline-flex items-center gap-1.5 font-mono">
                      <Phone className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
                      {lead.clientPhone}
                    </span>
                  )}
                  {lead.clientEmail && (
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
                      {lead.clientEmail}
                    </span>
                  )}
                </div>

                {/* Dados específicos do segmento */}
                {(lead.orderType ||
                  lead.deliveryAddress ||
                  lead.paymentMethod ||
                  lead.downPayment ||
                  lead.testDriveRequested ||
                  lead.tradeDetails ||
                  lead.visitType ||
                  lead.useFgts) && (
                  <div className="border-t border-slate-200 dark:border-slate-700 pt-3 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                    {lead.orderType && (
                      <p>
                        <span className="text-slate-500 dark:text-slate-400">Modalidade: </span>
                        <span className="font-medium">
                          {lead.orderType === 'retirada'
                            ? 'Retirada no Balcão'
                            : 'Entrega (Delivery)'}
                        </span>
                        {lead.quantity && lead.quantity > 1 ? ` · ${lead.quantity} un.` : ''}
                      </p>
                    )}
                    {lead.deliveryAddress && (
                      <p className="inline-flex items-start gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span>{lead.deliveryAddress}</span>
                      </p>
                    )}
                    {lead.changeFor && (
                      <p>
                        <span className="text-slate-500 dark:text-slate-400">Troco para: </span>
                        <span className="font-mono font-medium">{lead.changeFor}</span>
                      </p>
                    )}
                    {lead.visitType && (
                      <p>
                        <span className="text-slate-500 dark:text-slate-400">Objetivo: </span>
                        <span className="font-medium">
                          {lead.visitType === 'agendar_visita'
                            ? 'Agendamento de Visita Presencial'
                            : lead.visitType === 'alugar'
                              ? 'Proposta de Locação'
                              : 'Proposta de Aquisição'}
                        </span>
                      </p>
                    )}
                    {lead.testDriveRequested && (
                      <p className="font-medium brand-text">
                        Solicitou Test Drive presencial
                      </p>
                    )}
                    {lead.downPayment !== undefined && lead.downPayment !== null && lead.downPayment > 0 && (
                      <p>
                        <span className="text-slate-500 dark:text-slate-400">Entrada pretendida: </span>
                        <span className="font-mono font-medium">{formatCurrency(lead.downPayment)}</span>
                      </p>
                    )}
                    {lead.tradeDetails && (
                      <p>
                        <span className="text-slate-500 dark:text-slate-400">Bem na troca: </span>
                        <span>{lead.tradeDetails}</span>
                      </p>
                    )}
                    {lead.useFgts && (
                      <p className="font-medium text-emerald-700 dark:text-emerald-400">
                        Pretende utilizar FGTS
                      </p>
                    )}
                    {lead.paymentMethod && (
                      <p>
                        <span className="text-slate-500 dark:text-slate-400">Pagamento: </span>
                        <span className="font-medium">{formatPaymentMethod(lead.paymentMethod)}</span>
                      </p>
                    )}
                  </div>
                )}

                <div className="pt-1 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenMessages(lead.id)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl brand-btn px-3.5 py-2 text-xs font-semibold transition-all"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>Abrir conversa</span>
                  </button>

                  {whatsAppUrl && (
                    <a
                      href={whatsAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-emerald-800 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      <span>WhatsApp</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </section>

              {/* Agendamento de Serviço / Visita */}
              {(storeType === 'servico' ||
                lead.preferredDate ||
                lead.preferredTime ||
                lead.serviceLocationType ||
                lead.appointmentStatus) && (
                <section className="rounded-2xl border border-purple-200/80 dark:border-purple-900/70 bg-purple-50/40 dark:bg-purple-950/20 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                        Agendamento de Atendimento
                      </h3>
                    </div>
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded-md border ${
                        lead.appointmentStatus === 'confirmado'
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400'
                          : lead.appointmentStatus === 'reagendado'
                            ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {formatAppointmentStatus(lead.appointmentStatus)}
                    </span>
                  </div>

                  <div className="text-xs text-slate-700 dark:text-slate-300 space-y-1">
                    <p>
                      <span className="text-slate-500 dark:text-slate-400">Data e horário: </span>
                      <span className="font-semibold">
                        {formatIsoDateBr(lead.preferredDate) || 'A combinar'}
                        {lead.preferredTime ? ` às ${lead.preferredTime}` : ''}
                        {lead.preferredPeriod ? ` · ${formatPreferredPeriod(lead.preferredPeriod)}` : ''}
                      </span>
                    </p>
                    {lead.serviceLocationType && (
                      <p>
                        <span className="text-slate-500 dark:text-slate-400">Local: </span>
                        <span>{formatServiceLocation(lead.serviceLocationType)}</span>
                      </p>
                    )}
                    {lead.appointmentNote && (
                      <p className="italic text-slate-600 dark:text-slate-400">
                        Obs.: {lead.appointmentNote}
                      </p>
                    )}
                  </div>

                  {!showReschedule ? (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        disabled={isSavingSchedule || lead.appointmentStatus === 'confirmado'}
                        onClick={handleConfirmAppointment}
                        className="min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>
                          {lead.appointmentStatus === 'confirmado' ? 'Confirmado' : 'Confirmar'}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={isSavingSchedule}
                        onClick={() => setShowReschedule(true)}
                        className="min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors"
                      >
                        <CalendarClock className="h-3.5 w-3.5" />
                        <span>Reagendar</span>
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleRescheduleSubmit} className="space-y-3 pt-2 border-t border-purple-200/70 dark:border-purple-800/60">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Nova data *
                          </label>
                          <input
                            type="date"
                            required
                            value={schedDate}
                            onChange={(e) => setSchedDate(e.target.value)}
                            className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white brand-focus"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Horário (ex.: 14:30)
                          </label>
                          <input
                            type="text"
                            value={schedTime}
                            onChange={(e) => setSchedTime(e.target.value)}
                            placeholder="14:30"
                            className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white brand-focus"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Período
                          </label>
                          <select
                            value={schedPeriod}
                            onChange={(e) => setSchedPeriod(e.target.value)}
                            className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white brand-focus"
                          >
                            {PREFERRED_PERIOD_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Modalidade de atendimento
                          </label>
                          <select
                            value={schedLocation}
                            onChange={(e) => setSchedLocation(e.target.value)}
                            className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white brand-focus"
                          >
                            {SERVICE_LOCATION_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Observação ao cliente (opcional)
                        </label>
                        <input
                          type="text"
                          value={schedNote}
                          onChange={(e) => setSchedNote(e.target.value)}
                          placeholder="Ex.: Levar documento ou confirmar endereço"
                          className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white brand-focus"
                        />
                      </div>

                      {canSendEmail && (
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={notifyEmail}
                            onChange={(e) => setNotifyEmail(e.target.checked)}
                            className="h-4 w-4 rounded brand-accent"
                          />
                          <span className="text-xs text-slate-700 dark:text-slate-300">
                            Notificar cliente por e-mail sobre a nova data
                          </span>
                        </label>
                      )}

                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setShowReschedule(false)}
                          className="min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          disabled={isSavingSchedule}
                          className="min-h-[36px] rounded-xl brand-btn px-3.5 py-1.5 text-xs font-semibold transition-all disabled:opacity-60"
                        >
                          {isSavingSchedule ? 'Salvando...' : 'Salvar novo horário'}
                        </button>
                      </div>
                    </form>
                  )}
                </section>
              )}

              {/* Estágio e Anotações */}
              <form onSubmit={(e) => handleSave(e)} className="space-y-4">
                <div>
                  <label
                    htmlFor="lead-stage-select"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Estágio no funil ({storeCfg.label})
                  </label>
                  <select
                    id="lead-stage-select"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as LeadStatus)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 px-3.5 py-2 text-sm text-slate-900 dark:text-white brand-focus"
                  >
                    {stageOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="lead-notes-input"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Anotações internas do CRM
                  </label>
                  <textarea
                    id="lead-notes-input"
                    rows={4}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Registre detalhes da negociação, próximos passos ou observações..."
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 brand-focus"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2">
                    {status !== 'arquivado' && (
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={(e) => handleSave(e, 'arquivado')}
                        className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
                      >
                        <Archive className="h-3.5 w-3.5" />
                        <span>Arquivar</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => onRequestDelete(lead)}
                      className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-800/70 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Excluir</span>
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={isSaving}
                    className="min-h-[42px] rounded-xl brand-btn px-4 py-2 text-xs font-semibold transition-all disabled:opacity-60"
                  >
                    {isSaving ? 'Salvando...' : 'Salvar CRM'}
                  </button>
                </div>
              </form>

              {/* Histórico de interações (recolhido por padrão) */}
              <section className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-3">
                <button
                  type="button"
                  onClick={() => setIsHistoryExpanded((prev) => !prev)}
                  aria-expanded={isHistoryExpanded}
                  aria-controls="lead-history-list"
                  className={
                    isSingleInitialContactOnly && !isHistoryExpanded
                      ? 'w-full min-h-[40px] flex items-center justify-between gap-2 rounded-lg px-1.5 py-2 text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-100/70 dark:hover:bg-slate-800/60 transition-colors'
                      : 'w-full min-h-[44px] flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 dark:border-slate-800 brand-card-strong brand-hover-border px-3.5 py-2.5 text-left transition-colors'
                  }
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <History
                      className={`h-4 w-4 shrink-0 ${
                        isSingleInitialContactOnly && !isHistoryExpanded
                          ? 'text-slate-400 dark:text-slate-500'
                          : 'brand-text'
                      }`}
                    />
                    <span
                      className={`text-xs font-semibold truncate ${
                        isSingleInitialContactOnly && !isHistoryExpanded
                          ? 'text-slate-600 dark:text-slate-300'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      Ver histórico
                    </span>
                  </span>

                  <span className="inline-flex items-center gap-2 shrink-0">
                    <span
                      className={
                        isSingleInitialContactOnly && !isHistoryExpanded
                          ? 'text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums'
                          : 'text-[11px] font-semibold px-2 py-0.5 rounded-md brand-badge tabular-nums'
                      }
                    >
                      {messages.length} registro{messages.length === 1 ? '' : 's'}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                        isSingleInitialContactOnly && !isHistoryExpanded
                          ? 'text-slate-400 dark:text-slate-500'
                          : 'brand-text'
                      } ${isHistoryExpanded ? 'rotate-180' : ''}`}
                    />
                  </span>
                </button>

                {isHistoryExpanded && (
                  <div id="lead-history-list">
                    {messages.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400 px-1">
                        Nenhuma interação registrada neste lead ainda.
                      </p>
                    ) : (
                      <ul className="space-y-2.5">
                        {messages.map((msg) => (
                          <li
                            key={msg.id}
                            className={`rounded-xl border p-3 text-xs ${
                              msg.channel === 'nota_interna'
                                ? 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 text-amber-950 dark:text-amber-100'
                                : 'border-slate-200/80 dark:border-slate-800 brand-card-strong text-slate-800 dark:text-slate-200'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                              <span className="font-medium">
                                {msg.channel === 'nota_interna'
                                  ? 'Nota interna'
                                  : msg.channel === 'email'
                                    ? 'E-mail'
                                    : msg.channel === 'whatsapp_log'
                                      ? 'WhatsApp'
                                      : msg.isFromClient || msg.senderType === 'client'
                                        ? lead.clientName
                                        : 'Loja'}
                              </span>
                              <span className="tabular-nums">{formatDateTime(msg.createdAt)}</span>
                            </div>
                            <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </section>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
