import type { Lead } from '../types/api';
import { getApiBaseUrl } from '../services/apiConfig';
import { formatPreferredPeriod, formatServiceLocation } from '../config/storeModels';

export function formatCurrency(value?: number | string | null): string {
  if (value === undefined || value === null || value === '') return '—';
  const numeric = typeof value === 'number' ? value : Number(String(value).replace(',', '.'));
  if (!Number.isFinite(numeric)) return '—';
  return numeric.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 2,
  });
}

export function formatInteger(value?: number | string | null): string {
  if (value === undefined || value === null || value === '') return '0';
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return '0';
  return numeric.toLocaleString('pt-BR');
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatIsoDateBr(raw?: string | null): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (match) {
    return `${match[3]}/${match[2]}/${match[1]}`;
  }
  return trimmed;
}

export function formatRelativeTime(iso?: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Agora';
  if (diffMin < 60) return `${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours} h`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} d`;
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}

export function sanitizePhoneDigits(phone?: string | null): string {
  if (!phone) return '';
  return phone.replace(/\D/g, '');
}

export function buildWhatsAppUrl(phone?: string | null, prefillText?: string): string | null {
  const digits = sanitizePhoneDigits(phone);
  if (!digits) return null;
  const fullNumber = digits.length <= 11 ? `55${digits}` : digits;
  const base = `https://wa.me/${fullNumber}`;
  if (prefillText && prefillText.trim()) {
    return `${base}?text=${encodeURIComponent(prefillText.trim())}`;
  }
  return base;
}

export function buildAppointmentWhatsAppUrl(
  lead: Pick<
    Lead,
    | 'clientName'
    | 'clientPhone'
    | 'itemTitle'
    | 'item'
    | 'preferredDate'
    | 'preferredTime'
    | 'preferredPeriod'
    | 'serviceLocationType'
    | 'appointmentNote'
  >,
  storeName: string,
  action: 'confirmado' | 'reagendado' | 'consulta' = 'confirmado'
): string | null {
  const dateLabel = formatIsoDateBr(lead.preferredDate) || 'Data a combinar';
  const timePart = lead.preferredTime ? ` às *${lead.preferredTime}*` : '';
  const periodPart = lead.preferredPeriod
    ? ` (${formatPreferredPeriod(lead.preferredPeriod)})`
    : '';
  const locationLabel = formatServiceLocation(lead.serviceLocationType);
  const itemName = lead.itemTitle || lead.item?.title || 'nosso serviço';

  let text = '';
  if (action === 'reagendado') {
    text =
      `📅 *REAGENDAMENTO DE ATENDIMENTO — ${storeName}*\n\n` +
      `Olá, *${lead.clientName}*! Tudo bem?\n` +
      `Ajustamos o horário do seu atendimento de *${itemName}*:\n\n` +
      `📆 *Nova Data:* *${dateLabel}*${timePart}${periodPart}\n` +
      `📍 *Modalidade:* ${locationLabel}\n` +
      (lead.appointmentNote ? `📝 *Observação:* ${lead.appointmentNote}\n` : '') +
      `\nEssa nova data e horário ficam bons para você?`;
  } else if (action === 'confirmado') {
    text =
      `✅ *AGENDAMENTO CONFIRMADO — ${storeName}*\n\n` +
      `Olá, *${lead.clientName}*! Seu agendamento foi confirmado com sucesso:\n\n` +
      `🛠️ *Serviço:* ${itemName}\n` +
      `📆 *Data e Horário:* *${dateLabel}*${timePart}${periodPart}\n` +
      `📍 *Modalidade:* ${locationLabel}\n` +
      (lead.appointmentNote ? `📝 *Informações:* ${lead.appointmentNote}\n` : '') +
      `\nQualquer imprevisto ou necessidade de ajuste, é só responder por aqui!`;
  } else {
    text = `Olá, *${lead.clientName}*! Recebemos sua solicitação de agendamento para *${itemName}* (${dateLabel}${lead.preferredTime ? ` às ${lead.preferredTime}` : ''}) na *${storeName}*. Podemos confirmar esse horário com você?`;
  }

  return buildWhatsAppUrl(lead.clientPhone, text);
}

export function getPublicStoreUrl(slug?: string | null): string | null {
  const clean = slug?.trim().replace(/^\/+/, '');
  if (!clean) return null;
  const base = getApiBaseUrl() || 'https://www.3facil.com';
  return `${base.replace(/\/+$/, '')}/${clean}`;
}

export function getPublicItemUrl(slug?: string | null, itemId?: string | null): string | null {
  const storeUrl = getPublicStoreUrl(slug);
  if (!storeUrl) return null;
  if (!itemId) return storeUrl;
  return `${storeUrl}?item=${encodeURIComponent(itemId)}`;
}

export function capitalizeFirst(text?: string | null): string {
  const clean = text?.trim();
  if (!clean) return '';
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

function getShareEmoji(storeType?: string): string {
  switch (storeType) {
    case 'veiculo':
      return '🚗';
    case 'imovel':
      return '🏠';
    case 'servico':
      return '✨';
    case 'produto':
    default:
      return '🛍️';
  }
}

function getShareCta(storeType?: string): string {
  switch (storeType) {
    case 'veiculo':
      return 'Confira fotos e detalhes pelo link:';
    case 'imovel':
      return 'Veja fotos e agende sua visita:';
    case 'servico':
      return 'Confira detalhes e agende pelo link:';
    case 'produto':
    default:
      return 'Veja fotos e peça pelo link:';
  }
}

export function formatPhoneDisplay(phone?: string | null): string {
  const digits = sanitizePhoneDigits(phone);
  if (!digits) return '';
  const local = digits.length > 11 && digits.startsWith('55') ? digits.slice(2) : digits;
  if (local.length === 11) {
    return `(${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7)}`;
  }
  if (local.length === 10) {
    return `(${local.slice(0, 2)}) ${local.slice(2, 6)}-${local.slice(6)}`;
  }
  return phone?.trim() || '';
}

export function getSegmentHashtags(storeType?: string): string {
  switch (storeType) {
    case 'veiculo':
      return '#veiculos #carros #automoveis #3facil';
    case 'imovel':
      return '#imoveis #moradia #oportunidade #3facil';
    case 'servico':
      return '#servicos #atendimento #orcamento #3facil';
    case 'produto':
    default:
      return '#produtos #ofertas #compreonline #3facil';
  }
}

export function filterShareHighlights(highlights?: string[]): string[] {
  if (!highlights || highlights.length === 0) return [];
  const noisyPatterns = [
    /^geral$/i,
    /^\d+\s*un\.?$/i,
    /^sem estoque$/i,
    /^sku:/i,
    /^preço fixo$/i,
    /^sob consulta$/i,
  ];
  return highlights
    .map((h) => h.trim())
    .filter((h) => h.length > 0 && !noisyPatterns.some((re) => re.test(h)));
}

export function buildItemShareText(params: {
  title: string;
  priceText?: string | null;
  storeName?: string | null;
  storeType?: string;
  itemUrl: string;
  description?: string | null;
  conditionText?: string | null;
  highlights?: string[];
}): string {
  const emoji = getShareEmoji(params.storeType);
  const title = capitalizeFirst(params.title);
  const storeName = capitalizeFirst(params.storeName);
  const lines: string[] = [];

  if (storeName) {
    lines.push(`${emoji} ${storeName}`, '');
  }

  lines.push(storeName ? title : `${emoji} ${title}`);

  if (params.priceText) {
    lines.push(`💰 ${params.priceText}`);
  }

  if (params.conditionText && params.conditionText.trim()) {
    lines.push(`📌 ${params.conditionText.trim()}`);
  }

  const cleanHighlights = filterShareHighlights(params.highlights);
  if (cleanHighlights.length > 0) {
    lines.push('', cleanHighlights.slice(0, 4).join(' • '));
  } else if (params.description && params.description.trim()) {
    const shortDesc = params.description.trim().replace(/\s+/g, ' ');
    lines.push('', shortDesc.length > 120 ? `${shortDesc.slice(0, 117)}...` : shortDesc);
  }

  lines.push('', getShareCta(params.storeType), params.itemUrl, '', getSegmentHashtags(params.storeType));
  return lines.join('\n');
}

export function buildItemShareWhatsAppUrl(params: {
  title: string;
  priceText?: string | null;
  storeName?: string | null;
  storeType?: string;
  itemUrl: string;
  description?: string | null;
  conditionText?: string | null;
  highlights?: string[];
}): string {
  return `https://wa.me/?text=${encodeURIComponent(buildItemShareText(params))}`;
}

export function resolveMediaUrl(raw?: string | null): string {
  if (!raw) return '';
  if (
    raw.startsWith('http://') ||
    raw.startsWith('https://') ||
    raw.startsWith('data:') ||
    raw.startsWith('blob:')
  ) {
    return raw;
  }
  const base = getApiBaseUrl();
  if (!base) return raw;
  const normalizedPath = raw.startsWith('/') ? raw : `/${raw}`;
  return `${base}${normalizedPath}`;
}

export function extractUploadFilename(urlOrFilename: string): string {
  const clean = urlOrFilename.split('?')[0].split('#')[0];
  const segments = clean.split('/');
  return segments[segments.length - 1] || clean;
}
