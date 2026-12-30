import { $ as getLeadStatusTone, Dt as __toESM, E as require_jsx_runtime, Et as require_react, F as leadsApi, J as formatPaymentMethod, Q as getLeadStatusLabel, T as useAuth, U as SERVICE_LOCATION_OPTIONS, V as PREFERRED_PERIOD_OPTIONS, X as formatServiceLocation, Y as formatPreferredPeriod, b as formatRelativeTime, c as useBackHandler, d as buildAppointmentWhatsAppUrl, et as getStoreConfig, f as buildWhatsAppUrl, g as formatDateTime, h as formatCurrency, ht as CircleCheck, lt as LoaderCircle, ot as MessageSquare, pt as ExternalLink, q as formatAppointmentStatus, rt as X, st as Mail, t as ErrorBanner, tt as normalizeStoreType, u as usePullRefreshListener, ut as Kanban, v as formatIsoDateBr, vt as createLucideIcon, w as useViewport } from "./index-DE7Qda7c.js";
import { n as Search, t as PaginationBar } from "./PaginationBar-CkqtJk4e.js";
import { t as Phone } from "./phone-BE0FA_zB.js";
import { n as Trash2, t as ConfirmModal } from "./ConfirmModal-RDS762_S.js";
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Archive = createLucideIcon("archive", [
	["rect", {
		width: "20",
		height: "5",
		x: "2",
		y: "3",
		rx: "1",
		key: "1wp1u1"
	}],
	["path", {
		d: "M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8",
		key: "1s80jp"
	}],
	["path", {
		d: "M10 12h4",
		key: "a56b0p"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var CalendarClock = createLucideIcon("calendar-clock", [
	["path", {
		d: "M16 14v2.2l1.6 1",
		key: "fo4ql5"
	}],
	["path", {
		d: "M16 2v4",
		key: "4m81vk"
	}],
	["path", {
		d: "M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5",
		key: "1osxxc"
	}],
	["path", {
		d: "M3 10h5",
		key: "r794hk"
	}],
	["path", {
		d: "M8 2v4",
		key: "1cmpym"
	}],
	["circle", {
		cx: "16",
		cy: "16",
		r: "6",
		key: "qoo3c4"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Calendar = createLucideIcon("calendar", [
	["path", {
		d: "M8 2v4",
		key: "1cmpym"
	}],
	["path", {
		d: "M16 2v4",
		key: "4m81vk"
	}],
	["rect", {
		width: "18",
		height: "18",
		x: "3",
		y: "4",
		rx: "2",
		key: "1hopcy"
	}],
	["path", {
		d: "M3 10h18",
		key: "8toen8"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ChevronDown = createLucideIcon("chevron-down", [["path", {
	d: "m6 9 6 6 6-6",
	key: "qrunsl"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var History = createLucideIcon("history", [
	["path", {
		d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8",
		key: "1357e3"
	}],
	["path", {
		d: "M3 3v5h5",
		key: "1xhq8a"
	}],
	["path", {
		d: "M12 7v5l4 2",
		key: "1fdv2h"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var List = createLucideIcon("list", [
	["path", {
		d: "M3 5h.01",
		key: "18ugdj"
	}],
	["path", {
		d: "M3 12h.01",
		key: "nlz23k"
	}],
	["path", {
		d: "M3 19h.01",
		key: "noohij"
	}],
	["path", {
		d: "M8 5h13",
		key: "1pao27"
	}],
	["path", {
		d: "M8 12h13",
		key: "1za7za"
	}],
	["path", {
		d: "M8 19h13",
		key: "m83p4d"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var MapPin = createLucideIcon("map-pin", [["path", {
	d: "M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0",
	key: "1r0f0z"
}], ["circle", {
	cx: "12",
	cy: "10",
	r: "3",
	key: "ilqhr7"
}]]);
// src/components/crm/LeadDetailDrawer.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function LeadDetailDrawer({ leadId, storeType, onClose, onUpdated, onRequestDelete, onOpenMessages }) {
	const { store } = useAuth();
	const storeCfg = getStoreConfig(storeType);
	const [lead, setLead] = (0, import_react.useState)(null);
	const [messages, setMessages] = (0, import_react.useState)([]);
	const [status, setStatus] = (0, import_react.useState)("novo");
	const [notes, setNotes] = (0, import_react.useState)("");
	const [isLoading, setIsLoading] = (0, import_react.useState)(false);
	const [isSaving, setIsSaving] = (0, import_react.useState)(false);
	const [savedNotice, setSavedNotice] = (0, import_react.useState)(null);
	const [error, setError] = (0, import_react.useState)(null);
	const [isHistoryExpanded, setIsHistoryExpanded] = (0, import_react.useState)(false);
	const [showReschedule, setShowReschedule] = (0, import_react.useState)(false);
	const [schedDate, setSchedDate] = (0, import_react.useState)("");
	const [schedPeriod, setSchedPeriod] = (0, import_react.useState)("manha");
	const [schedTime, setSchedTime] = (0, import_react.useState)("");
	const [schedLocation, setSchedLocation] = (0, import_react.useState)("estabelecimento");
	const [schedNote, setSchedNote] = (0, import_react.useState)("");
	const [notifyEmail, setNotifyEmail] = (0, import_react.useState)(true);
	const [isSavingSchedule, setIsSavingSchedule] = (0, import_react.useState)(false);
	const [scheduleWhatsAppUrl, setScheduleWhatsAppUrl] = (0, import_react.useState)(null);
	useBackHandler(Boolean(leadId), onClose);
	(0, import_react.useEffect)(() => {
		if (!leadId) return;
		let active = true;
		setIsLoading(true);
		setError(null);
		setSavedNotice(null);
		setShowReschedule(false);
		setScheduleWhatsAppUrl(null);
		setIsHistoryExpanded(false);
		Promise.all([leadsApi.get(leadId), leadsApi.getMessages(leadId).catch(() => [])]).then(([leadRes, msgsRes]) => {
			if (!active) return;
			setLead(leadRes);
			setStatus(leadRes.status);
			setNotes(leadRes.notes || "");
			setSchedDate(leadRes.preferredDate || (/* @__PURE__ */ new Date()).toISOString().split("T")[0]);
			setSchedPeriod(leadRes.preferredPeriod || "manha");
			setSchedTime(leadRes.preferredTime || "");
			setSchedLocation(leadRes.serviceLocationType || "estabelecimento");
			setSchedNote(leadRes.appointmentNote || "");
			const hasRealEmail = Boolean(leadRes.clientEmail && !leadRes.clientEmail.endsWith("@cliente.3facil.com"));
			setNotifyEmail(hasRealEmail);
			if (Array.isArray(leadRes.messages) && leadRes.messages.length > 0) setMessages(leadRes.messages);
			else setMessages(msgsRes);
		}).catch((err) => {
			if (active) setError(err);
		}).finally(() => {
			if (active) setIsLoading(false);
		});
		return () => {
			active = false;
		};
	}, [leadId]);
	if (!leadId) return null;
	const canSendEmail = Boolean(lead?.clientEmail && !lead.clientEmail.endsWith("@cliente.3facil.com"));
	async function handleSave(e, nextStatusOverride) {
		e.preventDefault();
		if (!leadId) return;
		setIsSaving(true);
		setError(null);
		setSavedNotice(null);
		const targetStatus = nextStatusOverride ?? status;
		try {
			const updated = await leadsApi.update(leadId, {
				status: targetStatus,
				notes
			});
			setLead((prev) => prev ? {
				...prev,
				...updated
			} : updated);
			setStatus(updated.status);
			setNotes(updated.notes || "");
			setSavedNotice("Alterações salvas no CRM.");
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
				status: "em_contato",
				appointmentStatus: "confirmado",
				preferredDate: lead.preferredDate || schedDate || void 0,
				preferredPeriod: lead.preferredPeriod || schedPeriod || void 0,
				preferredTime: lead.preferredTime || void 0,
				serviceLocationType: lead.serviceLocationType || schedLocation || void 0,
				appointmentNote: lead.appointmentNote || void 0,
				notifyEmail: canSendEmail
			};
			const updated = await leadsApi.update(leadId, payload);
			const merged = {
				...lead,
				...payload,
				...updated,
				status: "em_contato"
			};
			setLead(merged);
			setStatus(merged.status);
			setShowReschedule(false);
			setScheduleWhatsAppUrl(buildAppointmentWhatsAppUrl(merged, store?.name || "Nossa Loja", "confirmado"));
			setSavedNotice(`Agendamento confirmado!${updated.emailSent ? " O cliente também recebeu confirmação por e-mail." : ""}`);
			onUpdated();
		} catch (err) {
			setError(err);
		} finally {
			setIsSavingSchedule(false);
		}
	}
	async function handleRescheduleSubmit(e) {
		e.preventDefault();
		if (!leadId || !lead) return;
		if (!schedDate.trim()) return;
		setIsSavingSchedule(true);
		setError(null);
		setSavedNotice(null);
		try {
			const payload = {
				status: "em_contato",
				appointmentStatus: "reagendado",
				preferredDate: schedDate.trim(),
				preferredPeriod: schedPeriod,
				preferredTime: schedTime.trim() || void 0,
				serviceLocationType: schedLocation,
				appointmentNote: schedNote.trim() || void 0,
				notifyEmail: notifyEmail && canSendEmail
			};
			const updated = await leadsApi.update(leadId, payload);
			const merged = {
				...lead,
				...payload,
				...updated,
				status: "em_contato"
			};
			setLead(merged);
			setStatus(merged.status);
			setShowReschedule(false);
			setScheduleWhatsAppUrl(buildAppointmentWhatsAppUrl(merged, store?.name || "Nossa Loja", "reagendado"));
			setSavedNotice(`Novo horário salvo!${updated.emailSent ? " O cliente foi notificado por e-mail." : ""}`);
			onUpdated();
		} catch (err) {
			setError(err);
		} finally {
			setIsSavingSchedule(false);
		}
	}
	const whatsAppUrl = buildWhatsAppUrl(lead?.clientPhone, `Olá ${lead?.clientName || ""}, sobre seu interesse em ${lead?.itemTitle || lead?.item?.title || "nosso anúncio"}.`);
	const stageOptions = [...storeCfg.funnelStages.map((s) => ({
		value: s.status,
		label: s.label
	})), {
		value: "arquivado",
		label: "Arquivado"
	}];
	const leadValue = lead?.proposalValue ?? lead?.estimatedValue ?? lead?.value ?? lead?.itemPrice ?? lead?.item?.price;
	const normalizeText = (value) => (value ?? "").replace(/\s+/g, " ").trim().toLowerCase();
	const normalizedClientMessage = normalizeText(lead?.clientMessage);
	const isClientMessageInHistory = Boolean(normalizedClientMessage && messages.some((msg) => normalizeText(msg.content) === normalizedClientMessage));
	const isSingleInitialContactOnly = messages.length === 1 && isClientMessageInHistory && normalizeText(messages[0]?.content) === normalizedClientMessage;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex justify-end bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-xs",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "lead-drawer-title",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-xl brand-card h-full flex flex-col shadow-2xl border-l border-slate-200/80 dark:border-slate-800",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 px-5 py-4 pt-safe",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						id: "lead-drawer-title",
						className: "font-display text-lg font-semibold text-slate-900 dark:text-white truncate",
						children: lead?.clientName || "Detalhes do Lead"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate",
						children: lead ? `${getLeadStatusLabel(storeType, lead.status)} · Criado em ${formatDateTime(lead.createdAt)}` : "Carregando informações"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: onClose,
					"aria-label": "Fechar detalhes do lead",
					className: "min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex-1 overflow-y-auto px-5 py-5 space-y-6 pb-safe",
				children: [
					error !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ErrorBanner, {
						error,
						onDismiss: () => setError(null)
					}),
					savedNotice && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 px-3.5 py-2.5 text-xs font-medium text-emerald-900 dark:text-emerald-200 space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: savedNotice })]
						}), scheduleWhatsAppUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
							href: scheduleWhatsAppUrl,
							target: "_blank",
							rel: "noopener noreferrer",
							className: "inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, { className: "h-3.5 w-3.5" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Avisar cliente no WhatsApp" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "h-3 w-3" })
							]
						})]
					}),
					isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "py-12 flex items-center justify-center gap-2 text-slate-500 dark:text-slate-400",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-5 w-5 animate-spin brand-text" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-sm",
							children: "Carregando ficha do lead..."
						})]
					}) : lead ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card-strong p-4 space-y-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-500 dark:text-slate-400",
										children: "Item de interesse"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm font-semibold text-slate-900 dark:text-white",
										children: lead.itemTitle || lead.item?.title || "Contato geral da loja"
									})] }), leadValue !== void 0 && leadValue !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-right",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-slate-500 dark:text-slate-400",
											children: "Valor estimado"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums",
											children: formatCurrency(leadValue)
										})]
									})]
								}),
								lead.clientMessage && !isClientMessageInHistory && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900/70 rounded-xl border border-slate-200/80 dark:border-slate-700/70 px-3 py-2 leading-relaxed",
									children: [
										"\"",
										lead.clientMessage,
										"\""
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "border-t border-slate-200 dark:border-slate-700 pt-3 flex flex-wrap gap-3 text-xs text-slate-700 dark:text-slate-300",
									children: [lead.clientPhone && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1.5 font-mono",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, { className: "h-3.5 w-3.5 text-slate-400 dark:text-slate-500" }), lead.clientPhone]
									}), lead.clientEmail && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "h-3.5 w-3.5 text-slate-400 dark:text-slate-500" }), lead.clientEmail]
									})]
								}),
								(lead.orderType || lead.deliveryAddress || lead.paymentMethod || lead.downPayment || lead.testDriveRequested || lead.tradeDetails || lead.visitType || lead.useFgts) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "border-t border-slate-200 dark:border-slate-700 pt-3 space-y-1.5 text-xs text-slate-700 dark:text-slate-300",
									children: [
										lead.orderType && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-slate-500 dark:text-slate-400",
												children: "Modalidade: "
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-medium",
												children: lead.orderType === "retirada" ? "Retirada no Balcão" : "Entrega (Delivery)"
											}),
											lead.quantity && lead.quantity > 1 ? ` · ${lead.quantity} un.` : ""
										] }),
										lead.deliveryAddress && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "inline-flex items-start gap-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: lead.deliveryAddress })]
										}),
										lead.changeFor && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-slate-500 dark:text-slate-400",
											children: "Troco para: "
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono font-medium",
											children: lead.changeFor
										})] }),
										lead.visitType && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-slate-500 dark:text-slate-400",
											children: "Objetivo: "
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-medium",
											children: lead.visitType === "agendar_visita" ? "Agendamento de Visita Presencial" : lead.visitType === "alugar" ? "Proposta de Locação" : "Proposta de Aquisição"
										})] }),
										lead.testDriveRequested && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-medium brand-text",
											children: "Solicitou Test Drive presencial"
										}),
										lead.downPayment !== void 0 && lead.downPayment !== null && lead.downPayment > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-slate-500 dark:text-slate-400",
											children: "Entrada pretendida: "
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono font-medium",
											children: formatCurrency(lead.downPayment)
										})] }),
										lead.tradeDetails && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-slate-500 dark:text-slate-400",
											children: "Bem na troca: "
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: lead.tradeDetails })] }),
										lead.useFgts && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-medium text-emerald-700 dark:text-emerald-400",
											children: "Pretende utilizar FGTS"
										}),
										lead.paymentMethod && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-slate-500 dark:text-slate-400",
											children: "Pagamento: "
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-medium",
											children: formatPaymentMethod(lead.paymentMethod)
										})] })
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "pt-1 flex flex-wrap gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => onOpenMessages(lead.id),
										className: "min-h-[40px] inline-flex items-center gap-1.5 rounded-xl brand-btn px-3.5 py-2 text-xs font-semibold transition-all",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageSquare, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Abrir conversa" })]
									}), whatsAppUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
										href: whatsAppUrl,
										target: "_blank",
										rel: "noopener noreferrer",
										className: "min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-emerald-800 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, { className: "h-3.5 w-3.5" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "WhatsApp" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "h-3 w-3" })
										]
									})]
								})
							]
						}),
						(storeType === "servico" || lead.preferredDate || lead.preferredTime || lead.serviceLocationType || lead.appointmentStatus) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "rounded-2xl border border-purple-200/80 dark:border-purple-900/70 bg-purple-50/40 dark:bg-purple-950/20 p-4 space-y-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "h-4 w-4 text-purple-600 dark:text-purple-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "text-sm font-semibold text-slate-900 dark:text-white",
											children: "Agendamento de Atendimento"
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `text-xs font-semibold px-2 py-0.5 rounded-md border ${lead.appointmentStatus === "confirmado" ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400" : lead.appointmentStatus === "reagendado" ? "bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"}`,
										children: formatAppointmentStatus(lead.appointmentStatus)
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-xs text-slate-700 dark:text-slate-300 space-y-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-slate-500 dark:text-slate-400",
											children: "Data e horário: "
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-semibold",
											children: [
												formatIsoDateBr(lead.preferredDate) || "A combinar",
												lead.preferredTime ? ` às ${lead.preferredTime}` : "",
												lead.preferredPeriod ? ` · ${formatPreferredPeriod(lead.preferredPeriod)}` : ""
											]
										})] }),
										lead.serviceLocationType && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-slate-500 dark:text-slate-400",
											children: "Local: "
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatServiceLocation(lead.serviceLocationType) })] }),
										lead.appointmentNote && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "italic text-slate-600 dark:text-slate-400",
											children: ["Obs.: ", lead.appointmentNote]
										})
									]
								}),
								!showReschedule ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-2 pt-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: isSavingSchedule || lead.appointmentStatus === "confirmado",
										onClick: handleConfirmAppointment,
										className: "min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: lead.appointmentStatus === "confirmado" ? "Confirmado" : "Confirmar" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: isSavingSchedule,
										onClick: () => setShowReschedule(true),
										className: "min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarClock, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Reagendar" })]
									})]
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
									onSubmit: handleRescheduleSubmit,
									className: "space-y-3 pt-2 border-t border-purple-200/70 dark:border-purple-800/60",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-2 gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1",
												children: "Nova data *"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "date",
												required: true,
												value: schedDate,
												onChange: (e) => setSchedDate(e.target.value),
												className: "w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white brand-focus"
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1",
												children: "Horário (ex.: 14:30)"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: schedTime,
												onChange: (e) => setSchedTime(e.target.value),
												placeholder: "14:30",
												className: "w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white brand-focus"
											})] })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1",
												children: "Período"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
												value: schedPeriod,
												onChange: (e) => setSchedPeriod(e.target.value),
												className: "w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white brand-focus",
												children: PREFERRED_PERIOD_OPTIONS.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: opt.value,
													children: opt.label
												}, opt.value))
											})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1",
												children: "Modalidade de atendimento"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
												value: schedLocation,
												onChange: (e) => setSchedLocation(e.target.value),
												className: "w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white brand-focus",
												children: SERVICE_LOCATION_OPTIONS.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: opt.value,
													children: opt.label
												}, opt.value))
											})] })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1",
											children: "Observação ao cliente (opcional)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: schedNote,
											onChange: (e) => setSchedNote(e.target.value),
											placeholder: "Ex.: Levar documento ou confirmar endereço",
											className: "w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white brand-focus"
										})] }),
										canSendEmail && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "flex items-center gap-2 cursor-pointer select-none",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "checkbox",
												checked: notifyEmail,
												onChange: (e) => setNotifyEmail(e.target.checked),
												className: "h-4 w-4 rounded brand-accent"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-xs text-slate-700 dark:text-slate-300",
												children: "Notificar cliente por e-mail sobre a nova data"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-end gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => setShowReschedule(false),
												className: "min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200",
												children: "Cancelar"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "submit",
												disabled: isSavingSchedule,
												className: "min-h-[36px] rounded-xl brand-btn px-3.5 py-1.5 text-xs font-semibold transition-all disabled:opacity-60",
												children: isSavingSchedule ? "Salvando..." : "Salvar novo horário"
											})]
										})
									]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
							onSubmit: (e) => handleSave(e),
							className: "space-y-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									htmlFor: "lead-stage-select",
									className: "block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5",
									children: [
										"Estágio no funil (",
										storeCfg.label,
										")"
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									id: "lead-stage-select",
									value: status,
									onChange: (e) => setStatus(e.target.value),
									className: "w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 px-3.5 py-2 text-sm text-slate-900 dark:text-white brand-focus",
									children: stageOptions.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: opt.value,
										children: opt.label
									}, opt.value))
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									htmlFor: "lead-notes-input",
									className: "block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5",
									children: "Anotações internas do CRM"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									id: "lead-notes-input",
									rows: 4,
									value: notes,
									onChange: (e) => setNotes(e.target.value),
									placeholder: "Registre detalhes da negociação, próximos passos ou observações...",
									className: "w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 brand-focus"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-3 pt-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2",
										children: [status !== "arquivado" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: isSaving,
											onClick: (e) => handleSave(e, "arquivado"),
											className: "min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Archive, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Arquivar" })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: isSaving,
											onClick: () => onRequestDelete(lead),
											className: "min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-800/70 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Excluir" })]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "submit",
										disabled: isSaving,
										className: "min-h-[42px] rounded-xl brand-btn px-4 py-2 text-xs font-semibold transition-all disabled:opacity-60",
										children: isSaving ? "Salvando..." : "Salvar CRM"
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "border-t border-slate-200 dark:border-slate-800 pt-4 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setIsHistoryExpanded((prev) => !prev),
								"aria-expanded": isHistoryExpanded,
								"aria-controls": "lead-history-list",
								className: isSingleInitialContactOnly && !isHistoryExpanded ? "w-full min-h-[40px] flex items-center justify-between gap-2 rounded-lg px-1.5 py-2 text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-100/70 dark:hover:bg-slate-800/60 transition-colors" : "w-full min-h-[44px] flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 dark:border-slate-800 brand-card-strong brand-hover-border px-3.5 py-2.5 text-left transition-colors",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-2 min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(History, { className: `h-4 w-4 shrink-0 ${isSingleInitialContactOnly && !isHistoryExpanded ? "text-slate-400 dark:text-slate-500" : "brand-text"}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `text-xs font-semibold truncate ${isSingleInitialContactOnly && !isHistoryExpanded ? "text-slate-600 dark:text-slate-300" : "text-slate-900 dark:text-white"}`,
										children: "Ver histórico"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-2 shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: isSingleInitialContactOnly && !isHistoryExpanded ? "text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums" : "text-[11px] font-semibold px-2 py-0.5 rounded-md brand-badge tabular-nums",
										children: [
											messages.length,
											" registro",
											messages.length === 1 ? "" : "s"
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: `h-4 w-4 shrink-0 transition-transform duration-200 ${isSingleInitialContactOnly && !isHistoryExpanded ? "text-slate-400 dark:text-slate-500" : "brand-text"} ${isHistoryExpanded ? "rotate-180" : ""}` })]
								})]
							}), isHistoryExpanded && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								id: "lead-history-list",
								children: messages.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500 dark:text-slate-400 px-1",
									children: "Nenhuma interação registrada neste lead ainda."
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
									className: "space-y-2.5",
									children: messages.map((msg) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
										className: `rounded-xl border p-3 text-xs ${msg.channel === "nota_interna" ? "border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 text-amber-950 dark:text-amber-100" : "border-slate-200/80 dark:border-slate-800 brand-card-strong text-slate-800 dark:text-slate-200"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 mb-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-medium",
												children: msg.channel === "nota_interna" ? "Nota interna" : msg.channel === "email" ? "E-mail" : msg.channel === "whatsapp_log" ? "WhatsApp" : msg.isFromClient || msg.senderType === "client" ? lead.clientName : "Loja"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "tabular-nums",
												children: formatDateTime(msg.createdAt)
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "whitespace-pre-wrap leading-relaxed",
											children: msg.content
										})]
									}, msg.id))
								})
							})]
						})
					] }) : null
				]
			})]
		})
	});
}
// src/pages/CrmPage.tsx
function CrmPage({ initialLeadId, onConsumeInitialLead, initialStatus, onConsumeInitialStatus, onOpenLeadInMessages }) {
	const { store, refreshStoreOverview } = useAuth();
	const { isMobileLayout } = useViewport();
	const storeType = normalizeStoreType(store?.type);
	const storeCfg = getStoreConfig(storeType);
	const [viewMode, setViewMode] = (0, import_react.useState)("kanban");
	const [leads, setLeads] = (0, import_react.useState)([]);
	const [pagination, setPagination] = (0, import_react.useState)({
		page: 1,
		limit: 20,
		total: 0,
		totalPages: 1
	});
	const [page, setPage] = (0, import_react.useState)(1);
	const [statusFilter, setStatusFilter] = (0, import_react.useState)(initialStatus ?? "");
	const [searchInput, setSearchInput] = (0, import_react.useState)("");
	const [query, setQuery] = (0, import_react.useState)("");
	const [isLoading, setIsLoading] = (0, import_react.useState)(true);
	const [error, setError] = (0, import_react.useState)(null);
	const [selectedLeadId, setSelectedLeadId] = (0, import_react.useState)(initialLeadId || null);
	const [draggingLeadId, setDraggingLeadId] = (0, import_react.useState)(null);
	const [updatingLeadId, setUpdatingLeadId] = (0, import_react.useState)(null);
	const [deleteTarget, setDeleteTarget] = (0, import_react.useState)(null);
	const [isDeleting, setIsDeleting] = (0, import_react.useState)(false);
	const limit = viewMode === "kanban" ? 50 : 20;
	const fetchLeads = (0, import_react.useCallback)(async () => {
		setIsLoading(true);
		setError(null);
		try {
			const res = await leadsApi.list({
				page,
				limit,
				status: statusFilter,
				q: query
			});
			setLeads(res.items);
			setPagination(res.pagination);
		} catch (err) {
			setError(err);
		} finally {
			setIsLoading(false);
		}
	}, [
		page,
		limit,
		statusFilter,
		query
	]);
	(0, import_react.useEffect)(() => {
		fetchLeads();
	}, [fetchLeads]);
	usePullRefreshListener(() => {
		fetchLeads();
	});
	(0, import_react.useEffect)(() => {
		const timer = window.setTimeout(() => {
			setPage(1);
			setQuery(searchInput.trim());
		}, 300);
		return () => window.clearTimeout(timer);
	}, [searchInput]);
	(0, import_react.useEffect)(() => {
		if (initialLeadId) {
			setSelectedLeadId(initialLeadId);
			onConsumeInitialLead?.();
		}
	}, [initialLeadId, onConsumeInitialLead]);
	(0, import_react.useEffect)(() => {
		if (initialStatus !== void 0 && initialStatus !== null) {
			setPage(1);
			setStatusFilter(initialStatus);
			onConsumeInitialStatus?.();
		}
	}, [initialStatus, onConsumeInitialStatus]);
	async function handleMoveStage(leadId, nextStatus) {
		setUpdatingLeadId(leadId);
		setError(null);
		const previous = leads;
		setLeads((curr) => curr.map((l) => l.id === leadId ? {
			...l,
			status: nextStatus
		} : l));
		try {
			await leadsApi.update(leadId, { status: nextStatus });
			refreshStoreOverview();
			if (statusFilter && statusFilter !== nextStatus) fetchLeads();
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
			if (selectedLeadId === deleteTarget.id) setSelectedLeadId(null);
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
	const filterTabs = [
		{
			value: "",
			label: "Todos ativos"
		},
		...storeCfg.funnelStages.map((s) => ({
			value: s.status,
			label: s.shortLabel
		})),
		{
			value: "arquivado",
			label: "Arquivados"
		}
	];
	const activeFilterTab = filterTabs.find((t) => t.value === statusFilter);
	const visibleStages = statusFilter ? storeCfg.funnelStages.filter((s) => s.status === statusFilter) : storeCfg.funnelStages;
	const activeLeadsForKanban = statusFilter === "arquivado" ? leads : leads.filter((l) => statusFilter ? l.status === statusFilter : l.status !== "arquivado");
	const displayedListLeads = statusFilter ? leads.filter((l) => l.status === statusFilter) : leads.filter((l) => l.status !== "arquivado");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
					className: "font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white inline-flex items-center gap-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "h-8 w-8 rounded-lg brand-badge inline-flex items-center justify-center shrink-0",
						"aria-hidden": "true",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Kanban, { className: "h-4 w-4" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["CRM — Funil de ", storeCfg.label] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-0.5 text-sm text-slate-600 dark:text-slate-400",
					children: "Acompanhe cada cliente pelas etapas personalizadas do seu segmento."
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "inline-flex items-center rounded-xl border border-slate-200/80 dark:border-slate-800 brand-card p-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => {
							setPage(1);
							setViewMode("kanban");
						},
						className: `min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs transition-all whitespace-nowrap ${viewMode === "kanban" ? "brand-btn font-semibold" : "font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Kanban, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Funil" })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => {
							setPage(1);
							setViewMode("list");
						},
						className: `min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs transition-all whitespace-nowrap ${viewMode === "list" ? "brand-btn font-semibold" : "font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(List, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Lista" })]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card p-4 space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, {
						className: "pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "search",
						value: searchInput,
						onChange: (e) => setSearchInput(e.target.value),
						placeholder: "Buscar por nome do cliente, e-mail, telefone ou anúncio...",
						className: "w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 pl-10 pr-3.5 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 brand-focus focus:bg-white dark:focus:bg-slate-800"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex flex-wrap items-center gap-1.5",
					children: filterTabs.map((tab) => {
						const active = statusFilter === tab.value;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => {
								setPage(1);
								setStatusFilter(tab.value);
							},
							className: `min-h-[36px] rounded-lg px-3 py-1.5 text-xs transition-all whitespace-nowrap ${active ? "brand-btn font-semibold" : "bg-slate-100 dark:bg-slate-800 font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white"}`,
							children: tab.label
						}, tab.value || "all");
					})
				})]
			}),
			error !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ErrorBanner, {
				error,
				onRetry: fetchLeads
			}),
			isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: `grid gap-4 ${isMobileLayout ? "grid-cols-1" : "grid-cols-1 md:grid-cols-3 lg:grid-cols-4"}`,
				children: storeCfg.funnelStages.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "h-64 rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card p-4 animate-pulse space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-4 w-28 rounded bg-slate-200 dark:bg-slate-800" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-20 rounded-xl bg-slate-100 dark:bg-slate-800/60" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-20 rounded-xl bg-slate-100 dark:bg-slate-800/60" })
					]
				}, s.status))
			}) : viewMode === "kanban" && statusFilter !== "arquivado" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "overflow-x-auto pb-2",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: `grid gap-4 ${isMobileLayout || visibleStages.length <= 1 ? "grid-cols-1" : visibleStages.length === 4 ? "grid-cols-1 md:grid-cols-2 xl:grid-cols-4 min-w-[320px]" : "grid-cols-1 md:grid-cols-3 min-w-[320px]"}`,
					children: visibleStages.map((stage) => {
						const stageLeads = activeLeadsForKanban.filter((l) => l.status === stage.status);
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							onDragOver: (e) => e.preventDefault(),
							onDrop: (e) => {
								e.preventDefault();
								if (draggingLeadId) {
									handleMoveStage(draggingLeadId, stage.status);
									setDraggingLeadId(null);
								}
							},
							className: "rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-stage-tile p-3.5 flex flex-col min-h-[260px]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2 pb-3 border-b border-slate-200/80 dark:border-slate-800",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "font-display text-sm font-semibold text-slate-900 dark:text-white truncate",
										children: stage.label
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-slate-500 dark:text-slate-400 truncate",
										children: stage.description
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono text-xs font-semibold brand-badge rounded-lg px-2 py-0.5 tabular-nums shrink-0",
									children: stageLeads.length
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mt-3 space-y-2.5 flex-1",
								children: stageLeads.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "rounded-xl border border-dashed border-slate-300 dark:border-slate-700 px-3 py-6 text-center text-xs text-slate-500 dark:text-slate-400",
									children: "Nenhum lead nesta etapa"
								}) : stageLeads.map((lead) => {
									const val = lead.proposalValue ?? lead.estimatedValue ?? lead.value ?? lead.itemPrice ?? lead.item?.price;
									const itemTitle = lead.itemTitle || lead.item?.title;
									const contextSummary = lead.preferredDate ? `Agenda: ${formatIsoDateBr(lead.preferredDate)}${lead.preferredTime ? ` às ${lead.preferredTime}` : ""} · ${formatAppointmentStatus(lead.appointmentStatus)}` : lead.orderType ? `${lead.orderType === "retirada" ? "Retirada" : "Entrega"}${lead.quantity ? ` · ${lead.quantity} un.` : ""}` : lead.testDriveRequested ? "Test Drive solicitado" : lead.visitType === "agendar_visita" ? "Visita presencial" : null;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										draggable: true,
										onDragStart: () => setDraggingLeadId(lead.id),
										onDragEnd: () => setDraggingLeadId(null),
										className: "rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 brand-hover-border transition-colors space-y-2.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => setSelectedLeadId(lead.id),
											className: "w-full text-left block",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-start justify-between gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "font-semibold text-sm text-slate-900 dark:text-white truncate",
														children: lead.clientName
													}), (lead.unreadCount ?? 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "inline-flex items-center rounded-md brand-badge px-1.5 py-0.5 text-[11px] font-semibold tabular-nums shrink-0",
														children: [
															lead.unreadCount,
															" nova",
															(lead.unreadCount ?? 0) > 1 ? "s" : ""
														]
													})]
												}),
												itemTitle && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-0.5 text-xs text-slate-600 dark:text-slate-400 truncate",
													children: itemTitle
												}),
												contextSummary && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "mt-1 text-[11px] font-medium text-purple-700 dark:text-purple-400 truncate",
													children: contextSummary
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "mt-1.5 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-mono font-medium text-slate-800 dark:text-slate-200 tabular-nums",
														children: val !== void 0 && val !== null ? formatCurrency(val) : "—"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "tabular-nums",
														children: formatRelativeTime(lead.createdAt)
													})]
												})
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
												"aria-label": `Mover ${lead.clientName} para estágio`,
												disabled: updatingLeadId === lead.id,
												value: lead.status,
												onChange: (e) => handleMoveStage(lead.id, e.target.value),
												className: "min-h-[32px] max-w-[155px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 brand-focus",
												children: [storeCfg.funnelStages.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: opt.status,
													children: opt.shortLabel
												}, opt.status)), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "arquivado",
													children: "Arquivar"
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => onOpenLeadInMessages(lead.id),
												"aria-label": `Mensagens de ${lead.clientName}`,
												className: "min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-lg brand-badge hover:brightness-95 dark:hover:brightness-110 transition-all",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageSquare, { className: "h-4 w-4" })
											})]
										})]
									}, lead.id);
								})
							})]
						}, stage.status);
					})
				})
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card overflow-hidden",
				children: [
					statusFilter === "arquivado" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 px-4 py-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Archive, { className: "h-4 w-4 text-slate-500 dark:text-slate-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-display text-sm font-semibold text-slate-900 dark:text-white",
								children: "Leads Arquivados"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-mono text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-0.5 tabular-nums",
							children: displayedListLeads.length
						})]
					}),
					displayedListLeads.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-6 py-14 text-center",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-display text-base font-semibold text-slate-900 dark:text-white",
							children: statusFilter === "arquivado" ? "Nenhum lead arquivado" : activeFilterTab && statusFilter ? `Nenhum lead em "${activeFilterTab.label}"` : "Nenhum lead encontrado"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 text-sm text-slate-500 dark:text-slate-400",
							children: "Ajuste sua busca ou filtro de estágio para visualizar outros contatos."
						})]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
						className: "divide-y divide-slate-100 dark:divide-slate-800",
						children: displayedListLeads.map((lead) => {
							const val = lead.proposalValue ?? lead.estimatedValue ?? lead.value ?? lead.itemPrice ?? lead.item?.price;
							const itemTitle = lead.itemTitle || lead.item?.title;
							const tone = getLeadStatusTone(lead.status);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
								className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setSelectedLeadId(lead.id),
									className: "min-w-0 flex-1 text-left",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-semibold text-sm text-slate-900 dark:text-white truncate",
												children: lead.clientName
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: `text-xs font-medium ${tone.text}`,
												children: ["· ", getLeadStatusLabel(storeType, lead.status)]
											}),
											(lead.unreadCount ?? 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center rounded-md brand-badge px-1.5 py-0.5 text-[11px] font-semibold tabular-nums",
												children: [
													lead.unreadCount,
													" não lida",
													(lead.unreadCount ?? 0) > 1 ? "s" : ""
												]
											}),
											lead.preferredDate && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-xs font-medium text-purple-700 dark:text-purple-400 tabular-nums",
												children: [
													"· Agenda ",
													formatIsoDateBr(lead.preferredDate),
													" (",
													formatAppointmentStatus(lead.appointmentStatus),
													")"
												]
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-1 text-xs text-slate-500 dark:text-slate-400 truncate",
										children: [
											itemTitle || "Contato geral",
											lead.clientPhone && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "mx-1.5 text-slate-300 dark:text-slate-700",
												"aria-hidden": "true",
												children: "·"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono",
												children: lead.clientPhone
											})] }),
											val !== void 0 && val !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "mx-1.5 text-slate-300 dark:text-slate-700",
												"aria-hidden": "true",
												children: "·"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono text-slate-700 dark:text-slate-300 tabular-nums",
												children: formatCurrency(val)
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "mx-1.5 text-slate-300 dark:text-slate-700",
												"aria-hidden": "true",
												children: "·"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "tabular-nums",
												children: formatRelativeTime(lead.createdAt)
											})
										]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2 shrink-0",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											"aria-label": `Alterar estágio de ${lead.clientName}`,
											disabled: updatingLeadId === lead.id,
											value: lead.status,
											onChange: (e) => handleMoveStage(lead.id, e.target.value),
											className: "min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 brand-focus",
											children: [storeCfg.funnelStages.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: opt.status,
												children: opt.label
											}, opt.status)), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "arquivado",
												children: "Arquivado"
											})]
										}),
										lead.status !== "arquivado" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => handleMoveStage(lead.id, "arquivado"),
											"aria-label": `Arquivar ${lead.clientName}`,
											className: "min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Archive, { className: "h-4 w-4" })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => onOpenLeadInMessages(lead.id),
											"aria-label": `Conversar com ${lead.clientName}`,
											className: "min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl brand-badge hover:brightness-95 dark:hover:brightness-110 transition-all",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageSquare, { className: "h-4 w-4" })
										})
									]
								})]
							}, lead.id);
						})
					}),
					displayedListLeads.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "px-4 pb-4",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PaginationBar, {
							pagination,
							onPageChange: (p) => setPage(p)
						})
					})
				]
			}),
			viewMode === "kanban" && pagination.totalPages > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card px-4 pb-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PaginationBar, {
					pagination,
					onPageChange: (p) => setPage(p)
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LeadDetailDrawer, {
				leadId: selectedLeadId,
				storeType,
				onClose: () => setSelectedLeadId(null),
				onUpdated: () => {
					fetchLeads();
					refreshStoreOverview();
				},
				onRequestDelete: (lead) => setDeleteTarget(lead),
				onOpenMessages: (id) => {
					setSelectedLeadId(null);
					onOpenLeadInMessages(id);
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfirmModal, {
				open: deleteTarget !== null,
				title: "Excluir lead",
				description: `Tem certeza que deseja excluir o lead "${deleteTarget?.clientName || ""}" e todo o seu histórico? Esta ação não pode ser desfeita.`,
				confirmLabel: "Excluir lead",
				destructive: true,
				isLoading: isDeleting,
				onCancel: () => setDeleteTarget(null),
				onConfirm: handleConfirmDelete
			})
		]
	});
}
export { CrmPage };
