import { Dt as __toESM, E as require_jsx_runtime, Et as require_react, F as leadsApi, N as inboxApi, Q as getLeadStatusLabel, S as getPublicStoreUrl, T as useAuth, _t as ArrowLeft, b as formatRelativeTime, c as useBackHandler, ct as Lock, f as buildWhatsAppUrl, g as formatDateTime, ht as CircleCheck, ot as MessageSquare, pt as ExternalLink, st as Mail, t as ErrorBanner, u as usePullRefreshListener, vt as createLucideIcon, w as useViewport } from "./index-J6sQP_Pz.js";
import { t as Phone } from "./phone-BkezcfwY.js";
import { n as Search, t as PaginationBar } from "./PaginationBar-pIyInCDm.js";
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var MessageCircle = createLucideIcon("message-circle", [["path", {
	d: "M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719",
	key: "1sd12s"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Send = createLucideIcon("send", [["path", {
	d: "M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z",
	key: "1ffxy3"
}], ["path", {
	d: "m21.854 2.147-10.94 10.939",
	key: "12cjpa"
}]]);
// src/pages/MensagensPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var CHANNEL_OPTIONS = [
	{
		id: "app",
		label: "Mensagem (App)",
		description: "Registro padrão no histórico"
	},
	{
		id: "email",
		label: "E-mail",
		description: "Envia também por e-mail ao cliente"
	},
	{
		id: "whatsapp_log",
		label: "WhatsApp",
		description: "Abre WhatsApp e registra contato"
	},
	{
		id: "nota_interna",
		label: "Nota interna",
		description: "Visível apenas para o lojista"
	}
];
function MensagensPage({ initialLeadId, onConsumeInitialLead, onOpenLeadInCrm }) {
	const { store, setUnreadMessages, refreshStoreOverview } = useAuth();
	const { isMobileLayout } = useViewport();
	const [threads, setThreads] = (0, import_react.useState)([]);
	const [pagination, setPagination] = (0, import_react.useState)({
		page: 1,
		limit: 20,
		total: 0,
		totalPages: 1
	});
	const [page, setPage] = (0, import_react.useState)(1);
	const [unreadOnly, setUnreadOnly] = (0, import_react.useState)(false);
	const [searchInput, setSearchInput] = (0, import_react.useState)("");
	const [query, setQuery] = (0, import_react.useState)("");
	const [isLoadingInbox, setIsLoadingInbox] = (0, import_react.useState)(true);
	const [inboxError, setInboxError] = (0, import_react.useState)(null);
	const [selectedLeadId, setSelectedLeadId] = (0, import_react.useState)(initialLeadId || null);
	const [activeLead, setActiveLead] = (0, import_react.useState)(null);
	const [messages, setMessages] = (0, import_react.useState)([]);
	const [isLoadingThread, setIsLoadingThread] = (0, import_react.useState)(false);
	const [threadError, setThreadError] = (0, import_react.useState)(null);
	const [channel, setChannel] = (0, import_react.useState)("app");
	const [subject, setSubject] = (0, import_react.useState)("");
	const [content, setContent] = (0, import_react.useState)("");
	const [isSending, setIsSending] = (0, import_react.useState)(false);
	const [sendFeedback, setSendFeedback] = (0, import_react.useState)(null);
	const messagesEndRef = (0, import_react.useRef)(null);
	const threadsRef = (0, import_react.useRef)(threads);
	threadsRef.current = threads;
	const fetchInbox = (0, import_react.useCallback)(async () => {
		setIsLoadingInbox(true);
		setInboxError(null);
		try {
			const res = await inboxApi.list({
				page,
				limit: 20,
				unreadOnly,
				q: query
			});
			setThreads(res.items);
			setPagination(res.pagination);
		} catch (err) {
			setInboxError(err);
		} finally {
			setIsLoadingInbox(false);
		}
	}, [
		page,
		unreadOnly,
		query
	]);
	(0, import_react.useEffect)(() => {
		fetchInbox();
	}, [fetchInbox]);
	usePullRefreshListener(() => {
		fetchInbox();
	});
	useBackHandler(isMobileLayout && Boolean(selectedLeadId), () => setSelectedLeadId(null));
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
	const loadConversation = (0, import_react.useCallback)(async (leadId) => {
		setIsLoadingThread(true);
		setThreadError(null);
		setSendFeedback(null);
		try {
			const [msgs, leadDetail] = await Promise.all([leadsApi.getMessages(leadId), leadsApi.get(leadId).catch(() => null)]);
			setMessages(msgs);
			if (leadDetail) setActiveLead(leadDetail);
			else {
				const matchedThread = threadsRef.current.find((t) => (t.leadId || t.id) === leadId);
				if (matchedThread) setActiveLead({
					id: leadId,
					clientName: matchedThread.clientName,
					clientEmail: matchedThread.clientEmail,
					clientPhone: matchedThread.clientPhone,
					status: matchedThread.status,
					itemTitle: matchedThread.itemTitle,
					createdAt: matchedThread.lastMessageAt
				});
			}
			try {
				await leadsApi.markRead(leadId);
				let readDelta = 0;
				setThreads((prev) => prev.map((t) => {
					if ((t.leadId || t.id) === leadId) {
						readDelta = t.unreadCount || 0;
						return {
							...t,
							unreadCount: 0
						};
					}
					return t;
				}));
				if (readDelta > 0) setUnreadMessages((prev) => Math.max(0, prev - readDelta));
			} catch {}
		} catch (err) {
			setThreadError(err);
		} finally {
			setIsLoadingThread(false);
		}
	}, [setUnreadMessages]);
	(0, import_react.useEffect)(() => {
		if (selectedLeadId) loadConversation(selectedLeadId);
		else {
			setActiveLead(null);
			setMessages([]);
		}
	}, [selectedLeadId, loadConversation]);
	(0, import_react.useEffect)(() => {
		messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
	}, [messages]);
	async function handleSend(e, overrideChannel) {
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
				subject: chosenChannel === "email" && subject.trim() ? subject.trim() : void 0
			});
			setMessages((prev) => [...prev, created]);
			setContent("");
			if (chosenChannel === "email") setSubject("");
			if (chosenChannel === "email" && created.emailStatus) {
				if (created.emailStatus.sent) setSendFeedback({
					type: "success",
					text: "E-mail enviado ao cliente e registrado no histórico."
				});
				else setSendFeedback({
					type: "warning",
					text: created.emailStatus.error || "Mensagem salva no histórico, mas não foi possível entregar o e-mail."
				});
			} else if (chosenChannel === "whatsapp_log") setSendFeedback({
				type: "success",
				text: "Contato via WhatsApp registrado no histórico."
			});
			else if (chosenChannel === "nota_interna") setSendFeedback({
				type: "success",
				text: "Nota interna adicionada (visível apenas para sua loja)."
			});
			setThreads((prev) => prev.map((t) => (t.leadId || t.id) === selectedLeadId ? {
				...t,
				unreadCount: 0,
				lastMessagePreview: trimmed,
				lastMessageAt: created.createdAt || (/* @__PURE__ */ new Date()).toISOString(),
				lastChannel: chosenChannel
			} : t));
			refreshStoreOverview();
		} catch (err) {
			setThreadError(err);
		} finally {
			setIsSending(false);
		}
	}
	const whatsAppHref = buildWhatsAppUrl(activeLead?.clientPhone, content.trim() || `Olá ${activeLead?.clientName || ""}, aqui é da ${store?.name || "loja"} na 3Fácil.`);
	async function handleWhatsAppAction() {
		if (!selectedLeadId) return;
		const textToLog = content.trim() || `Contato iniciado via WhatsApp com ${activeLead?.clientPhone || activeLead?.clientName || "o cliente"}.`;
		setIsSending(true);
		setThreadError(null);
		setSendFeedback(null);
		try {
			const created = await leadsApi.sendMessage(selectedLeadId, {
				content: textToLog,
				channel: "whatsapp_log"
			});
			setMessages((prev) => [...prev, created]);
			setContent("");
			setSendFeedback({
				type: "success",
				text: "Contato via WhatsApp registrado no histórico."
			});
			setThreads((prev) => prev.map((t) => (t.leadId || t.id) === selectedLeadId ? {
				...t,
				unreadCount: 0,
				lastMessagePreview: textToLog,
				lastMessageAt: created.createdAt || (/* @__PURE__ */ new Date()).toISOString(),
				lastChannel: "whatsapp_log"
			} : t));
			refreshStoreOverview();
		} catch (err) {
			setThreadError(err);
		} finally {
			setIsSending(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex flex-wrap items-center justify-between gap-3",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
					className: "font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white inline-flex items-center gap-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "h-8 w-8 rounded-lg brand-badge inline-flex items-center justify-center shrink-0",
						"aria-hidden": "true",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageSquare, { className: "h-4 w-4" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Mensagens" })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-0.5 text-sm text-slate-600 dark:text-slate-400",
					children: "Caixa de entrada ordenada por última atividade com atendimento multicanal."
				})] })
			}),
			inboxError !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ErrorBanner, {
				error: inboxError,
				onRetry: fetchInbox
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card overflow-hidden grid grid-cols-1 ${isMobileLayout ? "min-h-[540px]" : "lg:grid-cols-12 min-h-[580px] lg:h-[calc(100vh-11rem)]"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `${isMobileLayout ? selectedLeadId ? "hidden" : "flex" : `lg:col-span-4 xl:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 ${selectedLeadId ? "hidden lg:flex" : "flex"}`} flex-col min-h-0`,
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3.5 border-b border-slate-200 dark:border-slate-800 space-y-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, {
									className: "pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "search",
									value: searchInput,
									onChange: (e) => setSearchInput(e.target.value),
									placeholder: "Buscar cliente ou anúncio...",
									className: "w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 pl-9 pr-3 py-1.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 brand-focus focus:bg-white dark:focus:bg-slate-800"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => {
										setPage(1);
										setUnreadOnly(false);
									},
									className: `min-h-[34px] rounded-lg px-3 py-1 text-xs transition-all ${!unreadOnly ? "brand-btn font-semibold" : "bg-slate-100 dark:bg-slate-800 font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"}`,
									children: "Todas"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => {
										setPage(1);
										setUnreadOnly(true);
									},
									className: `min-h-[34px] rounded-lg px-3 py-1 text-xs transition-all ${unreadOnly ? "brand-btn font-semibold" : "bg-slate-100 dark:bg-slate-800 font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"}`,
									children: "Não lidas"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800",
							children: isLoadingInbox ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "p-4 space-y-3",
								children: [
									0,
									1,
									2,
									3
								].map((i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2 animate-pulse py-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-4 w-32 rounded bg-slate-200 dark:bg-slate-800" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-3 w-48 rounded bg-slate-200 dark:bg-slate-800" })]
								}, i))
							}) : threads.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "px-5 py-12 text-center",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageSquare, {
										className: "mx-auto h-8 w-8 text-slate-300 dark:text-slate-600",
										"aria-hidden": "true"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-2 text-sm font-medium text-slate-700 dark:text-slate-300",
										children: unreadOnly ? "Nenhuma conversa não lida" : "Caixa de entrada vazia"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-xs text-slate-500 dark:text-slate-400",
										children: query ? "Nenhum contato corresponde à sua busca." : "As conversas com clientes aparecerão aqui."
									})
								]
							}) : threads.map((thread) => {
								const threadId = thread.leadId || thread.id;
								const isSelected = selectedLeadId === threadId;
								const hasUnread = thread.unreadCount > 0;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setSelectedLeadId(threadId),
									className: `w-full text-left px-4 py-3.5 transition-all flex flex-col gap-1 ${isSelected ? "brand-selected-row" : hasUnread ? "brand-unread-row hover:brightness-95 dark:hover:brightness-110" : "hover:bg-slate-50/70 dark:hover:bg-slate-800/50"}`,
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `text-sm truncate ${hasUnread ? "font-bold text-slate-900 dark:text-white" : "font-semibold text-slate-800 dark:text-slate-200"}`,
												children: thread.clientName
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[11px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0",
												children: formatRelativeTime(thread.lastMessageAt)
											})]
										}),
										thread.itemTitle && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs brand-text font-medium truncate",
											children: thread.itemTitle
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2 mt-0.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: `text-xs truncate ${hasUnread ? "text-slate-900 dark:text-slate-100 font-medium" : "text-slate-500 dark:text-slate-400"}`,
												children: thread.lastMessagePreview || "Sem mensagens ainda"
											}), hasUnread && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "inline-flex min-w-[20px] h-5 items-center justify-center rounded-md brand-btn px-1.5 text-[11px] font-semibold tabular-nums shrink-0",
												children: thread.unreadCount
											})]
										})
									]
								}, threadId);
							})
						}),
						!isLoadingInbox && threads.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "px-3.5 pb-3.5 brand-card",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PaginationBar, {
								pagination,
								onPageChange: (p) => setPage(p)
							})
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: `${isMobileLayout ? selectedLeadId ? "flex" : "hidden" : `lg:col-span-8 xl:col-span-8 ${selectedLeadId ? "flex" : "hidden lg:flex"}`} flex-col min-h-0 bg-slate-50/40 dark:bg-slate-950/40`,
					children: !selectedLeadId ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex-1 flex flex-col items-center justify-center p-8 text-center",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageSquare, {
								className: "h-10 w-10 text-slate-300 dark:text-slate-600",
								"aria-hidden": "true"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "mt-3 font-display text-base font-semibold text-slate-800 dark:text-slate-200",
								children: "Selecione uma conversa"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400",
								children: "Escolha um cliente na lista ao lado para ler o histórico, responder por App ou E-mail, abrir WhatsApp ou registrar notas internas."
							})
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "brand-card-strong border-b border-slate-200/80 dark:border-slate-800 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3 min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setSelectedLeadId(null),
									"aria-label": "Voltar para caixa de entrada",
									className: `${isMobileLayout ? "" : "lg:hidden"} min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0`,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "h-4 w-4" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "font-display text-base font-semibold text-slate-900 dark:text-white truncate",
										children: activeLead?.clientName || "Carregando cliente..."
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs text-slate-500 dark:text-slate-400 truncate",
										children: [
											activeLead?.status && getLeadStatusLabel(store?.type, activeLead.status),
											activeLead?.itemTitle && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "mx-1.5 text-slate-300 dark:text-slate-700",
												"aria-hidden": "true",
												children: "·"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: activeLead.itemTitle })] }),
											activeLead?.clientPhone && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "mx-1.5 text-slate-300 dark:text-slate-700",
												"aria-hidden": "true",
												children: "·"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono",
												children: activeLead.clientPhone
											})] }),
											activeLead?.clientEmail && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "mx-1.5 text-slate-300 dark:text-slate-700",
												"aria-hidden": "true",
												children: "·"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: activeLead.clientEmail })] })
										]
									})]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2 shrink-0",
								children: [whatsAppHref && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
									href: whatsAppHref,
									target: "_blank",
									rel: "noopener noreferrer",
									onClick: () => {
										handleWhatsAppAction();
									},
									className: "min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 px-3 py-1.5 text-xs font-medium text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors whitespace-nowrap",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, { className: "h-3.5 w-3.5" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "WhatsApp" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "h-3 w-3" })
									]
								}), onOpenLeadInCrm && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => onOpenLeadInCrm(selectedLeadId),
									className: "min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap",
									children: "Ver no CRM"
								})]
							})]
						}),
						threadError !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "p-4 pb-0",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ErrorBanner, {
								error: threadError,
								onDismiss: () => setThreadError(null)
							})
						}),
						sendFeedback && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `mx-4 mt-3 rounded-xl border px-3.5 py-2.5 text-xs font-medium flex items-center gap-2 ${sendFeedback.type === "success" ? "border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200" : "border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-4 w-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: sendFeedback.text })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex-1 overflow-y-auto p-4 space-y-3",
							children: [isLoadingThread ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "py-10 text-center text-sm text-slate-500 dark:text-slate-400",
								children: "Carregando histórico de mensagens..."
							}) : messages.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "py-10 text-center text-sm text-slate-500 dark:text-slate-400",
								children: "Nenhuma mensagem registrada nesta conversa ainda."
							}) : messages.map((msg) => {
								const isInbound = msg.isFromClient === true || msg.senderType === "client" || msg.direction === "inbound";
								const isNote = msg.channel === "nota_interna";
								const isWhatsApp = msg.channel === "whatsapp_log";
								const isEmail = msg.channel === "email";
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: `flex flex-col ${isInbound ? "items-start" : "items-end"}`,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: `max-w-[88%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm border ${isNote ? "bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800 text-amber-950 dark:text-amber-100" : isInbound ? "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100" : "brand-btn border-transparent"}`,
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: `mb-1 flex items-center gap-1.5 text-[11px] font-medium ${isNote ? "text-amber-800 dark:text-amber-300" : isInbound ? "text-slate-500 dark:text-slate-400" : "brand-on-primary-muted"}`,
												children: [
													isNote && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "h-3 w-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Nota interna (somente lojista)" })] }),
													isEmail && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "h-3 w-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["E-mail", msg.subject ? ` · ${msg.subject}` : ""] })] }),
													isWhatsApp && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-3 w-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Registro de WhatsApp" })] }),
													!isNote && !isEmail && !isWhatsApp && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isInbound ? activeLead?.clientName || "Cliente" : "Loja (App)" })
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "whitespace-pre-wrap leading-relaxed",
												children: msg.content
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: `mt-1.5 text-[10px] tabular-nums ${isNote ? "text-amber-700 dark:text-amber-400" : isInbound ? "text-slate-400 dark:text-slate-500" : "brand-on-primary-muted"}`,
												children: [formatDateTime(msg.createdAt), isEmail && msg.emailStatus && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "ml-2",
													children: ["· ", msg.emailStatus.sent ? "E-mail enviado" : "Falha no envio do e-mail"]
												})]
											})
										]
									})
								}, msg.id);
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { ref: messagesEndRef })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
							onSubmit: (e) => handleSend(e),
							className: "brand-card-strong border-t border-slate-200/80 dark:border-slate-800 p-3.5 sm:p-4 space-y-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex items-center gap-1.5 overflow-x-auto pb-0.5",
									children: CHANNEL_OPTIONS.map((opt) => {
										const active = channel === opt.id;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setChannel(opt.id),
											className: `min-h-[34px] rounded-lg px-3 py-1 text-xs transition-all whitespace-nowrap shrink-0 ${active ? opt.id === "nota_interna" ? "bg-amber-600 text-white font-semibold" : "brand-btn font-semibold" : "bg-slate-100 dark:bg-slate-800 font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"}`,
											children: opt.label
										}, opt.id);
									})
								}),
								channel === "email" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: subject,
									onChange: (e) => setSubject(e.target.value),
									placeholder: "Assunto do e-mail (opcional)",
									className: "w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 px-3 py-1.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 brand-focus"
								}),
								channel !== "nota_interna" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex items-center gap-1.5 overflow-x-auto pb-0.5",
									children: (() => {
										const clientFirst = (activeLead?.clientName || "").trim().split(/\s+/)[0] || "";
										const storeLabel = store?.name || "nossa loja";
										const storeLink = getPublicStoreUrl(store?.slug);
										const addressParts = [
											store?.address,
											store?.neighborhood,
											store?.city
										].filter(Boolean).join(", ");
										return [
											{
												label: "Saudação",
												text: `Olá${clientFirst ? `, ${clientFirst}` : ""}! Obrigado por entrar em contato com ${storeLabel}. Como posso te ajudar hoje?`
											},
											{
												label: "Disponível",
												text: "Sim, está disponível! Posso separar para você ou tirar alguma dúvida?"
											},
											...addressParts ? [{
												label: "Endereço",
												text: `Nosso endereço é: ${addressParts}. Será um prazer receber você!`
											}] : [],
											...storeLink ? [{
												label: "Vitrine",
												text: `Você pode ver todas as opções e fotos atualizadas no nosso catálogo: ${storeLink}`
											}] : [],
											{
												label: "Agradecer",
												text: "Obrigado pelo retorno! Qualquer dúvida estou por aqui."
											}
										].map((tpl) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setContent((prev) => prev.trim() ? `${prev.trim()} ${tpl.text}` : tpl.text),
											className: "min-h-[30px] rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 brand-hover-border hover:opacity-90 transition-colors whitespace-nowrap shrink-0",
											children: tpl.label
										}, tpl.label));
									})()
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-col sm:flex-row gap-2.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
										rows: 2,
										value: content,
										onChange: (e) => setContent(e.target.value),
										placeholder: channel === "nota_interna" ? "Escreva uma anotação interna visível apenas para sua loja..." : channel === "email" ? "Escreva a mensagem que será enviada por e-mail ao cliente..." : channel === "whatsapp_log" ? "Resumo do contato feito pelo WhatsApp..." : "Digite sua resposta para o cliente...",
										className: "flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 brand-focus resize-none"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex sm:flex-col justify-end gap-2 shrink-0",
										children: channel === "whatsapp_log" && whatsAppHref ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
											href: whatsAppHref,
											target: "_blank",
											rel: "noopener noreferrer",
											onClick: () => {
												handleWhatsAppAction();
											},
											className: "min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors whitespace-nowrap",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Abrir WhatsApp e Registrar" })]
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "submit",
											disabled: isSending || !content.trim(),
											className: `min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all whitespace-nowrap disabled:opacity-50 ${channel === "nota_interna" ? "bg-amber-600 text-white hover:bg-amber-700" : "brand-btn"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isSending ? "Enviando..." : "Enviar" })]
										})
									})]
								})
							]
						})
					] })
				})]
			})
		]
	});
}
export { MensagensPage };
