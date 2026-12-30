import { t as ArrowRight } from "./arrow-right-D1IkO9i9.js";
import { n as Copy, r as Check, t as Share2 } from "./share-2-C5ZB4SDv.js";
import { Dt as __toESM, E as require_jsx_runtime, Et as require_react, F as leadsApi, Q as getLeadStatusLabel, S as getPublicStoreUrl, T as useAuth, _ as formatInteger, at as Package, b as formatRelativeTime, et as getStoreConfig, ft as EyeOff, h as formatCurrency, ht as CircleCheck, j as dashboardApi, k as clearApiCache, ot as MessageSquare, pt as ExternalLink, q as formatAppointmentStatus, t as ErrorBanner, tt as normalizeStoreType, u as usePullRefreshListener, ut as Kanban, v as formatIsoDateBr, vt as createLucideIcon, w as useViewport } from "./index-DE7Qda7c.js";
import { t as ChevronRight } from "./chevron-right-aMTx7hfj.js";
import { n as Globe, t as RefreshCw } from "./refresh-cw-WpMKCCbO.js";
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Settings = createLucideIcon("settings", [["path", {
	d: "M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915",
	key: "1i5ecw"
}], ["circle", {
	cx: "12",
	cy: "12",
	r: "3",
	key: "1v7zrd"
}]]);
// src/utils/assistantSummary.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var ASSISTANT_WELCOME_STORAGE_KEY = "3facil_assistant_welcome_seen";
var STALLED_THRESHOLD_MS = 1728e5;
function getSafeStorage() {
	try {
		return typeof localStorage !== "undefined" ? localStorage : null;
	} catch {
		return null;
	}
}
function buildWelcomeStorageKey(storeId) {
	const cleanId = storeId?.trim();
	return cleanId ? `${ASSISTANT_WELCOME_STORAGE_KEY}::${cleanId}` : ASSISTANT_WELCOME_STORAGE_KEY;
}
function readAssistantWelcomeSeen(storeId, storage = getSafeStorage()) {
	try {
		const scopedKey = buildWelcomeStorageKey(storeId);
		if (storage?.getItem(scopedKey) === "true") return true;
		return false;
	} catch {
		return false;
	}
}
function markAssistantWelcomeSeen(storeId, storage = getSafeStorage()) {
	try {
		const scopedKey = buildWelcomeStorageKey(storeId);
		storage?.setItem(scopedKey, "true");
	} catch {}
}
function getLocalIsoDate(date = /* @__PURE__ */ new Date()) {
	return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function extractDateIso(raw) {
	if (!raw) return null;
	const trimmed = raw.trim();
	const isoMatch = /^(\d{4}-\d{2}-\d{2})/.exec(trimmed);
	if (isoMatch) return isoMatch[1];
	const brMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
	if (brMatch) return `${brMatch[3]}-${brMatch[2]}-${brMatch[1]}`;
	return null;
}
function parseTimestampMs(raw) {
	if (!raw) return null;
	const ms = new Date(raw).getTime();
	return Number.isFinite(ms) ? ms : null;
}
function getSegmentLeadNouns(storeType) {
	switch (storeType) {
		case "veiculo": return {
			newSingular: "novo interessado",
			newPlural: "novos interessados",
			scheduledSingular: "visita/test drive agendado para hoje",
			scheduledPlural: "visitas/test drives agendados para hoje",
			stalledSingular: "negociação parada esperando ação",
			stalledPlural: "negociações paradas esperando ação",
			allCaughtUpDetail: "nenhum interessado novo sem retorno, visita de hoje ou negociação parada."
		};
		case "imovel": return {
			newSingular: "novo contato",
			newPlural: "novos contatos",
			scheduledSingular: "visita agendada para hoje",
			scheduledPlural: "visitas agendadas para hoje",
			stalledSingular: "atendimento parado esperando ação",
			stalledPlural: "atendimentos parados esperando ação",
			allCaughtUpDetail: "nenhum contato novo sem resposta, visita de hoje ou negociação parada."
		};
		case "servico": return {
			newSingular: "nova solicitação",
			newPlural: "novas solicitações",
			scheduledSingular: "atendimento agendado para hoje",
			scheduledPlural: "atendimentos agendados para hoje",
			stalledSingular: "atendimento parado esperando ação",
			stalledPlural: "atendimentos parados esperando ação",
			allCaughtUpDetail: "nenhuma solicitação nova sem retorno, horário de hoje ou orçamento parado."
		};
		default: return {
			newSingular: "novo pedido",
			newPlural: "novos pedidos",
			scheduledSingular: "agendamento para hoje",
			scheduledPlural: "agendamentos para hoje",
			stalledSingular: "pedido parado esperando ação",
			stalledPlural: "pedidos parados esperando ação",
			allCaughtUpDetail: "nenhum pedido novo sem resposta, entrega agendada de hoje ou atendimento parado."
		};
	}
}
function getStageShortLabel(storeType, status) {
	return getStoreConfig(storeType).funnelStages.find((s) => s.status === status)?.shortLabel || getLeadStatusLabel(storeType, status);
}
function pickDominantStage(items, validStages, fallbackStage) {
	if (items.length === 0) return fallbackStage;
	const counts = /* @__PURE__ */ new Map();
	for (const item of items) {
		if (!validStages.includes(item.status)) continue;
		counts.set(item.status, (counts.get(item.status) ?? 0) + 1);
	}
	let bestStage = fallbackStage;
	let bestCount = -1;
	for (const [stage, count] of counts.entries()) if (count > bestCount) {
		bestCount = count;
		bestStage = stage;
	}
	return bestStage;
}
function buildAssistantSummary(params) {
	const storeType = normalizeStoreType(params.storeType);
	const storeCfg = getStoreConfig(storeType);
	const validFunnelStages = storeCfg.funnelStages.map((s) => s.status);
	const nouns = getSegmentLeadNouns(storeType);
	const now = params.now ?? /* @__PURE__ */ new Date();
	const todayIso = getLocalIsoDate(now);
	const uniqueLeads = [];
	const seenIds = /* @__PURE__ */ new Set();
	for (const item of params.leads ?? []) {
		if (!item || !item.id || seenIds.has(item.id)) continue;
		seenIds.add(item.id);
		uniqueLeads.push(item);
	}
	const newFromStats = params.crmStats?.byStatus?.novo;
	const newUnhandledCount = typeof newFromStats === "number" && Number.isFinite(newFromStats) ? Math.max(0, newFromStats) : uniqueLeads.filter((l) => l.status === "novo").length;
	const newUnhandledStage = "novo";
	const newUnhandledStageLabel = getLeadStatusLabel(storeType, newUnhandledStage);
	const scheduledTodayLeads = uniqueLeads.filter((l) => {
		if (l.status === "fechado" || l.status === "arquivado") return false;
		return extractDateIso(l.preferredDate) === todayIso;
	});
	const scheduledTodayCount = scheduledTodayLeads.length;
	const scheduledTodayStage = pickDominantStage(scheduledTodayLeads, validFunnelStages, validFunnelStages.includes("em_contato") ? "em_contato" : "novo");
	const scheduledTodayStageLabel = getLeadStatusLabel(storeType, scheduledTodayStage);
	const intermediateStages = validFunnelStages.filter((s) => s !== "novo" && s !== "fechado" && s !== "arquivado");
	const stalledLeads = uniqueLeads.filter((l) => {
		if (!intermediateStages.includes(l.status)) return false;
		const prefIso = extractDateIso(l.preferredDate);
		if (prefIso && prefIso >= todayIso) return false;
		if ((l.unreadCount ?? 0) > 0) return true;
		const lastMs = parseTimestampMs(l.lastMessageAt) ?? parseTimestampMs(l.updatedAt) ?? parseTimestampMs(l.createdAt);
		if (lastMs === null) return false;
		return now.getTime() - lastMs >= STALLED_THRESHOLD_MS;
	});
	const stalledCount = stalledLeads.length;
	const stalledStage = pickDominantStage(stalledLeads, intermediateStages, intermediateStages[0] ?? "em_contato");
	const stalledStageLabel = getLeadStatusLabel(storeType, stalledStage);
	const actions = [];
	if (newUnhandledCount > 0) actions.push({
		key: "new_unhandled",
		count: newUnhandledCount,
		stage: newUnhandledStage,
		stageLabel: newUnhandledStageLabel,
		chipLabel: `${getStageShortLabel(storeType, newUnhandledStage)} (${newUnhandledCount})`
	});
	if (scheduledTodayCount > 0) actions.push({
		key: "scheduled_today",
		count: scheduledTodayCount,
		stage: scheduledTodayStage,
		stageLabel: scheduledTodayStageLabel,
		chipLabel: `Hoje: ${getStageShortLabel(storeType, scheduledTodayStage)} (${scheduledTodayCount})`
	});
	if (stalledCount > 0) actions.push({
		key: "stalled",
		count: stalledCount,
		stage: stalledStage,
		stageLabel: stalledStageLabel,
		chipLabel: `Parados: ${getStageShortLabel(storeType, stalledStage)} (${stalledCount})`
	});
	const totalActionable = newUnhandledCount + scheduledTodayCount + stalledCount;
	const allCaughtUp = totalActionable === 0;
	let headline;
	if (allCaughtUp) headline = `Tudo em dia no funil de ${storeCfg.label}: ${nouns.allCaughtUpDetail}`;
	else {
		const parts = [];
		if (newUnhandledCount > 0) parts.push(`${newUnhandledCount} ${newUnhandledCount === 1 ? nouns.newSingular : nouns.newPlural} em ${newUnhandledStageLabel}`);
		if (scheduledTodayCount > 0) parts.push(`${scheduledTodayCount} ${scheduledTodayCount === 1 ? nouns.scheduledSingular : nouns.scheduledPlural} (${scheduledTodayStageLabel})`);
		if (stalledCount > 0) parts.push(`${stalledCount} ${stalledCount === 1 ? nouns.stalledSingular : nouns.stalledPlural} em ${stalledStageLabel}`);
		if (parts.length === 1) headline = `Você tem ${parts[0]}.`;
		else if (parts.length === 2) headline = `Você tem ${parts[0]} e ${parts[1]}.`;
		else headline = `Você tem ${parts[0]}, ${parts[1]} e ${parts[2]}.`;
	}
	const primaryAction = actions[0] ?? null;
	const primaryStage = primaryAction ? primaryAction.stage : "";
	const primaryActionLabel = primaryAction ? `Abrir ${getStageShortLabel(storeType, primaryAction.stage)}` : "Ver funil";
	return {
		storeType,
		storeLabel: storeCfg.label,
		newUnhandledCount,
		newUnhandledStage,
		newUnhandledStageLabel,
		scheduledTodayCount,
		scheduledTodayStage,
		scheduledTodayStageLabel,
		stalledCount,
		stalledStage,
		stalledStageLabel,
		totalActionable,
		allCaughtUp,
		primaryStage,
		primaryActionLabel,
		headline,
		actions
	};
}
// src/components/dashboard/AssistantStrip.tsx
var import_jsx_runtime = require_jsx_runtime();
var WELCOME_HIGHLIGHTS = [
	{
		title: "Vitrine com link",
		detail: "endereço público da loja pronto para compartilhar com clientes."
	},
	{
		title: "Quadro de etapas qualificado",
		detail: "CRM organizado com as etapas reais do seu segmento."
	},
	{
		title: "Aviso de nova proposta",
		detail: "notificação no celular na hora, mesmo com o app fechado."
	},
	{
		title: "Arte pronta",
		detail: "imagem pronta para divulgar seus anúncios no WhatsApp e redes."
	},
	{
		title: "Anúncios mais procurados",
		detail: "catálogo e destaques organizados para acompanhar o interesse."
	},
	{
		title: "Três canais",
		detail: "tudo sincronizado para você atender no desktop, na web e no app."
	}
];
function AssistantStrip({ storeId, storeName, summary, isLoading, hasData, onOpenCrmStage }) {
	const [welcomeSeen, setWelcomeSeen] = (0, import_react.useState)(() => readAssistantWelcomeSeen(storeId));
	(0, import_react.useEffect)(() => {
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
	if (!welcomeSeen) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": "Boas-vindas do assistente do lojista",
		className: "rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card p-4 sm:p-5 space-y-3.5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-end sm:items-center gap-3.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
					src: "/atendente-virtual-3facil.png",
					alt: "Atendente virtual da 3Fácil",
					className: "h-16 w-16 sm:h-20 sm:w-20 object-contain object-bottom shrink-0 select-none bg-transparent",
					draggable: false
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0 flex-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-sm sm:text-base font-semibold leading-snug text-slate-900 dark:text-white",
						children: [
							"Olá",
							storeName ? `, ${storeName}` : "",
							"! Sou seu atendente virtual da 3Fácil."
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed",
						children: [
							"Bem-vindo ao painel de ",
							summary.storeLabel,
							". Por aqui você acompanha tudo o que já funciona no site:"
						]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 border-t border-slate-200/70 dark:border-slate-800 pt-3 text-xs text-slate-700 dark:text-slate-300 leading-relaxed",
				children: WELCOME_HIGHLIGHTS.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: "min-w-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-semibold text-slate-900 dark:text-white",
							children: [item.title, ":"]
						}),
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: item.detail })
					]
				}, item.title))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-2 pt-1",
				children: [hasData && !summary.allCaughtUp ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: handleWelcomeOpenCrm,
					className: "min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold brand-text hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: summary.primaryActionLabel }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "h-3.5 w-3.5 shrink-0" })]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-xs text-slate-500 dark:text-slate-400",
					children: "Resumo diário pronto na tela inicial."
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: handleAcknowledgeWelcome,
					className: "min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl brand-btn px-4 py-2 text-xs font-semibold transition-all ml-auto",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Entendi, ver resumo do dia" })
				})]
			})
		]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
		"aria-label": "Assistente do lojista",
		className: "rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card px-3.5 pt-2.5 pb-2.5 sm:px-5 sm:py-3",
		children: isLoading && !hasData ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-3.5",
			"aria-busy": "true",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
				src: "/atendente-virtual-3facil.png",
				alt: "Atendente virtual da 3Fácil",
				className: "h-14 w-14 sm:h-16 sm:w-16 object-contain object-bottom shrink-0 select-none bg-transparent",
				draggable: false
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0 flex-1 space-y-2 py-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-3.5 w-3/4 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-3 w-1/2 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" })]
			})]
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-end sm:items-center gap-3 sm:gap-4",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: () => onOpenCrmStage(summary.primaryStage),
				"aria-label": summary.primaryActionLabel,
				className: "shrink-0 bg-transparent p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 rounded-xl",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
					src: "/atendente-virtual-3facil.png",
					alt: "Atendente virtual da 3Fácil",
					className: "h-14 w-14 sm:h-16 sm:w-16 object-contain object-bottom shrink-0 select-none bg-transparent",
					draggable: false
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0 flex-1 space-y-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => onOpenCrmStage(summary.primaryStage),
					className: "w-full text-left group flex items-start justify-between gap-2 focus-visible:outline-none",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 flex-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs sm:text-sm font-medium leading-snug text-slate-800 dark:text-slate-100",
							children: [summary.allCaughtUp && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
								className: "inline-block h-3.5 w-3.5 mr-1.5 -mt-0.5 text-emerald-600 dark:text-emerald-400",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: summary.headline })]
						}), summary.actions.length <= 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "mt-1 inline-flex items-center gap-1 text-xs font-semibold brand-text group-hover:underline",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: summary.primaryActionLabel }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "h-3.5 w-3.5 shrink-0" })]
						})]
					}), summary.actions.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
						className: "h-4 w-4 shrink-0 mt-0.5 brand-text opacity-80 group-hover:translate-x-0.5 transition-transform",
						"aria-hidden": "true"
					})]
				}), summary.actions.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex flex-wrap items-center gap-1.5",
					children: summary.actions.map((action) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => onOpenCrmStage(action.stage),
						className: "min-h-[36px] inline-flex items-center gap-1 rounded-lg brand-badge px-2.5 py-1 text-xs font-semibold hover:brightness-95 dark:hover:brightness-110 transition-all whitespace-nowrap",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: action.chipLabel }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, {
							className: "h-3 w-3 shrink-0",
							"aria-hidden": "true"
						})]
					}, action.key))
				})]
			})]
		})
	});
}
// src/pages/DashboardPage.tsx
function DashboardPage({ onNavigateTab, onOpenCrmStage, onOpenLeadInCrm, onOpenLeadInMessages }) {
	const { user, store, dashboardData, setDashboardData, mergeStore, setUnreadMessages } = useAuth();
	const { isMobileLayout } = useViewport();
	const [data, setData] = (0, import_react.useState)(() => dashboardData);
	const [crmLeads, setCrmLeads] = (0, import_react.useState)([]);
	const [isLoading, setIsLoading] = (0, import_react.useState)(() => !dashboardData);
	const [error, setError] = (0, import_react.useState)(null);
	const [copiedUrl, setCopiedUrl] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		if (dashboardData) {
			setData(dashboardData);
			setIsLoading(false);
		}
	}, [dashboardData]);
	const fetchCrmLeadsForAssistant = (0, import_react.useCallback)(async () => {
		try {
			const leadsRes = await leadsApi.list({
				page: 1,
				limit: 50,
				status: ""
			});
			setCrmLeads(leadsRes.items);
		} catch {}
	}, []);
	const fetchDashboard = (0, import_react.useCallback)(async (force = false) => {
		setIsLoading(true);
		setError(null);
		if (force) clearApiCache();
		try {
			const [dashResult, leadsResult] = await Promise.allSettled([dashboardApi.get(force), leadsApi.list({
				page: 1,
				limit: 50,
				status: ""
			})]);
			if (dashResult.status === "fulfilled") {
				const res = dashResult.value;
				setData(res);
				setDashboardData(res);
				if (res.store) mergeStore(res.store);
				if (res.crmStats) setUnreadMessages(res.crmStats.unreadMessages ?? 0);
			} else setError(dashResult.reason);
			if (leadsResult.status === "fulfilled") setCrmLeads(leadsResult.value.items);
		} catch (err) {
			setError(err);
		} finally {
			setIsLoading(false);
		}
	}, [
		setDashboardData,
		mergeStore,
		setUnreadMessages
	]);
	(0, import_react.useEffect)(() => {
		if (!dashboardData) fetchDashboard(false);
		else fetchCrmLeadsForAssistant();
	}, [
		dashboardData,
		fetchDashboard,
		fetchCrmLeadsForAssistant
	]);
	usePullRefreshListener(() => {
		fetchDashboard(true);
	});
	const effectiveStore = store || data?.store;
	const storeCfg = getStoreConfig(effectiveStore?.type);
	const publicUrl = getPublicStoreUrl(effectiveStore?.slug || data?.store?.slug);
	const assistantSummary = (0, import_react.useMemo)(() => buildAssistantSummary({
		storeType: effectiveStore?.type,
		crmStats: data?.crmStats,
		leads: crmLeads.length > 0 ? crmLeads : data?.recentLeads
	}), [
		effectiveStore?.type,
		data?.crmStats,
		data?.recentLeads,
		crmLeads
	]);
	async function handleCopyPublicUrl() {
		if (!publicUrl) return;
		try {
			await navigator.clipboard.writeText(publicUrl);
			setCopiedUrl(true);
			window.setTimeout(() => setCopiedUrl(false), 2200);
		} catch {}
	}
	const whatsappShareHref = publicUrl ? `https://wa.me/?text=${encodeURIComponent(`Confira nosso catálogo online (${effectiveStore?.name || "Nossa Loja"}): ${publicUrl}`)}` : null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white truncate",
						children: effectiveStore?.name || "Resumo da Loja"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-1.5 flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-400",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "inline-flex items-center rounded-md brand-badge px-2 py-0.5 text-xs font-semibold",
							children: ["Modelo: ", storeCfg.label]
						}), effectiveStore && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-slate-300 dark:text-slate-700",
							"aria-hidden": "true",
							children: "·"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "inline-flex items-center gap-1.5 font-medium",
							children: effectiveStore.isPublished ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
								className: "h-4 w-4 text-emerald-600 dark:text-emerald-400",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-emerald-700 dark:text-emerald-400",
								children: "Vitrine publicada"
							})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, {
								className: "h-4 w-4 text-amber-600 dark:text-amber-400",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-amber-700 dark:text-amber-400",
								children: "Vitrine em rascunho"
							})] })
						})] })]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => fetchDashboard(true),
					disabled: isLoading,
					className: "min-h-[42px] inline-flex items-center gap-2 rounded-xl border border-slate-200/80 dark:border-slate-800 brand-card px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:brightness-95 dark:hover:brightness-110 transition-all whitespace-nowrap shrink-0 disabled:opacity-60",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `h-4 w-4 brand-text ${isLoading ? "animate-spin" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Atualizar" })]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AssistantStrip, {
				storeId: effectiveStore?.id || user?.storeId || null,
				storeName: effectiveStore?.name,
				summary: assistantSummary,
				isLoading,
				hasData: Boolean(data),
				onOpenCrmStage
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				"aria-label": "Link público da vitrine",
				className: "overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card-strong",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "h-1 w-full brand-strip",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-4 sm:p-5",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `flex flex-col gap-3.5 ${isMobileLayout ? "" : "lg:flex-row lg:items-center lg:justify-between lg:gap-4"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-3 min-w-0 flex-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "h-10 w-10 rounded-xl brand-badge flex items-center justify-center shrink-0",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Globe, {
									className: "h-5 w-5",
									"aria-hidden": "true"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-semibold leading-snug text-slate-900 dark:text-white line-clamp-2",
									children: "Link do seu catálogo para clientes"
								}), publicUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 font-mono text-xs sm:text-sm brand-text truncate",
									children: publicUrl
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-xs text-slate-500 dark:text-slate-400 leading-snug",
									children: "Configure ou confira o endereço público da loja na aba Minha Loja."
								})]
							})]
						}), publicUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: isMobileLayout ? "grid grid-cols-2 gap-2 w-full" : "flex flex-wrap items-center gap-2 shrink-0",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: handleCopyPublicUrl,
									className: `min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap ${isMobileLayout ? "w-full" : ""}`,
									children: copiedUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-emerald-700 dark:text-emerald-400",
										children: "Link copiado"
									})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "h-3.5 w-3.5 text-slate-500 dark:text-slate-400 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Copiar link" })] })
								}),
								whatsappShareHref && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
									href: whatsappShareHref,
									target: "_blank",
									rel: "noopener noreferrer",
									className: `min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-2 text-xs font-medium text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors whitespace-nowrap ${isMobileLayout ? "w-full" : ""}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "h-3.5 w-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Enviar" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
									href: publicUrl,
									target: "_blank",
									rel: "noopener noreferrer",
									className: `min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl brand-btn px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap ${isMobileLayout ? "col-span-2 w-full" : ""}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Abrir site" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "h-3.5 w-3.5 shrink-0" })]
								})
							]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: isMobileLayout ? "w-full" : "shrink-0",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => onNavigateTab("loja"),
								className: `min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl brand-btn px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap ${isMobileLayout ? "w-full" : ""}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Settings, { className: "h-3.5 w-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Configurar Minha Loja" })]
							})
						})]
					})
				})]
			}),
			error !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ErrorBanner, {
				error,
				onRetry: () => fetchDashboard(true)
			}),
			isLoading && !data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-6",
				"aria-busy": "true",
				"aria-label": "Carregando indicadores",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-3 gap-3",
					children: [
						0,
						1,
						2
					].map((idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "h-24 rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card p-4 animate-pulse",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-3 w-16 rounded bg-slate-200 dark:bg-slate-800" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mt-3 h-7 w-12 rounded bg-slate-200 dark:bg-slate-800" })]
					}, idx))
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-2 lg:grid-cols-4 gap-4",
					children: [
						0,
						1,
						2,
						3
					].map((idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "h-28 rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card p-5 animate-pulse",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-3 w-24 rounded bg-slate-200 dark:bg-slate-800" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mt-4 h-7 w-24 rounded bg-slate-200 dark:bg-slate-800" })]
					}, idx))
				})]
			}),
			data && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					"aria-labelledby": "section-anuncios-title",
					className: "space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							id: "section-anuncios-title",
							className: "font-display text-base font-semibold text-slate-900 dark:text-white inline-flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "h-7 w-7 rounded-lg brand-badge inline-flex items-center justify-center shrink-0",
								"aria-hidden": "true",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Package, { className: "h-4 w-4" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								"Anúncios (",
								storeCfg.catalogLabel,
								")"
							] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => onNavigateTab("anuncios"),
							className: "min-h-[36px] inline-flex items-center gap-1 text-sm font-semibold brand-text hover:opacity-80 transition-opacity whitespace-nowrap shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Gerenciar catálogo" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "h-4 w-4" })]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `grid gap-2.5 ${isMobileLayout ? "grid-cols-3" : "grid-cols-1 sm:grid-cols-3 gap-4"}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card ${isMobileLayout ? "p-3.5" : "p-5"}`,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-medium text-slate-500 dark:text-slate-400",
										children: "Total"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1.5 font-mono text-xl sm:text-2xl font-semibold text-slate-900 dark:text-white tabular-nums",
										children: formatInteger(data.itemsStats?.total)
									}),
									!isMobileLayout && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-xs text-slate-500 dark:text-slate-400",
										children: "Itens cadastrados na loja"
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card ${isMobileLayout ? "p-3.5" : "p-5"}`,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-medium text-slate-500 dark:text-slate-400",
										children: "Ativos"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1.5 font-mono text-xl sm:text-2xl font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums",
										children: formatInteger(data.itemsStats?.active)
									}),
									!isMobileLayout && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-xs text-slate-500 dark:text-slate-400",
										children: "Visíveis na vitrine 3Fácil"
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card ${isMobileLayout ? "p-3.5" : "p-5"}`,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs font-medium text-slate-500 dark:text-slate-400",
										children: "Destaques"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1.5 font-mono text-xl sm:text-2xl font-semibold brand-text tabular-nums",
										children: formatInteger(data.itemsStats?.featured)
									}),
									!isMobileLayout && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-xs text-slate-500 dark:text-slate-400",
										children: "Priorizados nas buscas"
									})
								]
							})
						]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					"aria-labelledby": "section-crm-title",
					className: "space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
								id: "section-crm-title",
								className: "font-display text-base font-semibold text-slate-900 dark:text-white inline-flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "h-7 w-7 rounded-lg brand-badge inline-flex items-center justify-center shrink-0",
									"aria-hidden": "true",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageSquare, { className: "h-4 w-4" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "CRM e Mensagens" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => onNavigateTab("mensagens"),
								className: "min-h-[36px] inline-flex items-center gap-1 text-sm font-semibold brand-text hover:opacity-80 transition-opacity whitespace-nowrap shrink-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Abrir mensagens" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "h-4 w-4" })]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `grid grid-cols-2 gap-3 ${isMobileLayout ? "" : "lg:grid-cols-4 gap-4"}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card p-4 sm:p-5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-medium text-slate-500 dark:text-slate-400",
											children: "Total de leads"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums",
											children: formatInteger(data.crmStats?.total)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 text-xs text-slate-500 dark:text-slate-400",
											children: "Contatos no funil"
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card p-4 sm:p-5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-medium text-slate-500 dark:text-slate-400",
											children: "Valor em pipeline"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-2 font-mono text-xl sm:text-2xl font-semibold text-slate-900 dark:text-white tabular-nums truncate",
											children: formatCurrency(data.crmStats?.pipelineValue)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 text-xs text-slate-500 dark:text-slate-400",
											children: "Volume estimado ativo"
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card p-4 sm:p-5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-medium text-slate-500 dark:text-slate-400",
											children: "Leads não lidos"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-2 font-mono text-2xl font-semibold text-amber-600 dark:text-amber-400 tabular-nums",
											children: formatInteger(data.crmStats?.unreadLeads)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 text-xs text-slate-500 dark:text-slate-400",
											children: "Aguardando atendimento"
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card p-4 sm:p-5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-medium text-slate-500 dark:text-slate-400",
											children: "Mensagens não lidas"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-2 font-mono text-2xl font-semibold brand-text tabular-nums",
											children: formatInteger(data.crmStats?.unreadMessages)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 text-xs text-slate-500 dark:text-slate-400",
											children: "Conversas pendentes"
										})
									]
								})
							]
						}),
						data.crmStats?.byStatus && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card p-5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-4 mb-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
									className: "text-sm font-semibold text-slate-900 dark:text-white",
									children: [
										"Distribuição por estágio (",
										storeCfg.label,
										")"
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => onNavigateTab("crm"),
									className: "text-xs font-semibold brand-text hover:opacity-80 transition-opacity whitespace-nowrap shrink-0",
									children: "Ver funil"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: `grid grid-cols-2 gap-3 ${isMobileLayout ? "" : "sm:grid-cols-3 lg:grid-cols-5"}`,
								children: [...storeCfg.funnelStages, {
									status: "arquivado",
									label: "Arquivados",
									shortLabel: "Arquivados",
									description: "Leads encerrados"
								}].map((stage) => {
									const count = data.crmStats.byStatus[stage.status] ?? 0;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => onNavigateTab("crm"),
										className: "text-left rounded-xl brand-stage-tile px-3.5 py-3 border border-slate-200/60 dark:border-slate-800 hover:brightness-95 dark:hover:brightness-110 transition-all",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-slate-600 dark:text-slate-400 truncate",
											children: stage.label
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 font-mono text-lg font-semibold text-slate-900 dark:text-white tabular-nums",
											children: formatInteger(count)
										})]
									}, stage.status);
								})
							})]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					"aria-labelledby": "section-recent-leads",
					className: "rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200/70 dark:border-slate-800",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							id: "section-recent-leads",
							className: "font-display text-base font-semibold text-slate-900 dark:text-white inline-flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "h-7 w-7 rounded-lg brand-badge inline-flex items-center justify-center shrink-0",
								"aria-hidden": "true",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Kanban, { className: "h-4 w-4" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Leads recentes" })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500 dark:text-slate-400 mt-0.5",
							children: "Toque em um contato para ver os detalhes no CRM"
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => onNavigateTab("crm"),
							className: "min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 dark:border-slate-700 brand-badge px-3 py-1.5 text-xs font-semibold hover:brightness-95 dark:hover:brightness-110 transition-all whitespace-nowrap shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Kanban, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Abrir CRM" })]
						})]
					}), !data.recentLeads || data.recentLeads.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-5 py-10 text-center",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Package, {
								className: "mx-auto h-8 w-8 text-slate-300 dark:text-slate-600",
								"aria-hidden": "true"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-2 text-sm font-medium text-slate-700 dark:text-slate-300",
								children: "Nenhum lead recente ainda"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-xs text-slate-500 dark:text-slate-400",
								children: "Quando clientes entrarem em contato pelos seus anúncios, eles aparecerão aqui."
							})
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
						className: "divide-y divide-slate-100 dark:divide-slate-800",
						children: data.recentLeads.map((lead) => {
							const itemTitle = lead.itemTitle || lead.item?.title;
							const leadValue = lead.proposalValue ?? lead.estimatedValue ?? lead.value ?? lead.item?.price;
							const stageLabel = getLeadStatusLabel(effectiveStore?.type, lead.status);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
								className: "flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => onOpenLeadInCrm(lead.id),
									className: "min-w-0 flex-1 text-left group",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-medium text-sm text-slate-900 dark:text-white brand-group-hover-text truncate transition-colors",
												children: lead.clientName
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
												className: "text-[11px] font-medium text-purple-700 dark:text-purple-400 tabular-nums",
												children: [
													"· Agenda: ",
													formatIsoDateBr(lead.preferredDate),
													lead.appointmentStatus ? ` (${formatAppointmentStatus(lead.appointmentStatus)})` : ""
												]
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-1 text-xs text-slate-500 dark:text-slate-400 truncate",
										children: [
											stageLabel,
											itemTitle && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "mx-1.5 text-slate-300 dark:text-slate-700",
												"aria-hidden": "true",
												children: "·"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: itemTitle })] }),
											leadValue !== void 0 && leadValue !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "mx-1.5 text-slate-300 dark:text-slate-700",
												"aria-hidden": "true",
												children: "·"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono tabular-nums text-slate-700 dark:text-slate-300",
												children: formatCurrency(leadValue)
											})] }),
											lead.createdAt && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "mx-1.5 text-slate-300 dark:text-slate-700",
												"aria-hidden": "true",
												children: "·"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "tabular-nums",
												children: formatRelativeTime(lead.createdAt)
											})] })
										]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2 shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => onOpenLeadInMessages(lead.id),
										className: "min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageSquare, { className: "h-3.5 w-3.5 brand-text" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Responder" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => onOpenLeadInCrm(lead.id),
										"aria-label": `Abrir ${lead.clientName} no CRM`,
										className: "min-h-[38px] min-w-[34px] inline-flex items-center justify-center rounded-xl text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "h-4 w-4" })
									})]
								})]
							}, lead.id);
						})
					})]
				})
			] })
		]
	});
}
export { DashboardPage };
