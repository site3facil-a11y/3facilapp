import type {
  AuthUser,
  CatalogItem,
  DashboardResponse,
  InboxConversation,
  Lead,
  LeadMessage,
  LeadStatus,
  MessageChannel,
  PaginatedResult,
  PaginationMeta,
  StoreInfo,
  UploadResponse,
} from '../types/api';
import { getApiBaseUrl } from './apiConfig';

const TOKEN_STORAGE_KEY = '3facil_lojista_token';
const USER_STORAGE_KEY = '3facil_lojista_user';

export class ApiError extends Error {
  status: number;
  details: string[];

  constructor(status: number, message: string, details: string[] = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

let unauthorizedHandler: ((reason?: string) => void) | null = null;

export function registerUnauthorizedHandler(handler: (reason?: string) => void): void {
  unauthorizedHandler = handler;
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredSession(token: string, user: AuthUser): void {
  try {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  } catch {
    // ignore storage errors
  }
}

export function getStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function clearStoredSession(): void {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
  clearApiCache();
}

const GET_CACHE_TTL_MS = 20_000;
const getResponseCache = new Map<string, { data: unknown; expiresAt: number }>();
const inflightGets = new Map<string, Promise<unknown>>();

export function clearApiCache(): void {
  getResponseCache.clear();
  inflightGets.clear();
}

function parseDetails(rawDetails: unknown): string[] {
  if (!rawDetails) return [];
  if (typeof rawDetails === 'string') return [rawDetails];
  if (Array.isArray(rawDetails)) {
    return rawDetails
      .map((entry) => {
        if (typeof entry === 'string') return entry;
        if (entry && typeof entry === 'object') {
          const obj = entry as Record<string, unknown>;
          const rawPath = obj.field || obj.path || obj.param;
          const field = Array.isArray(rawPath) ? rawPath.join('.') : rawPath;
          const msg = obj.message || obj.msg || obj.error;
          if (field && msg) return `${String(field)}: ${String(msg)}`;
          if (msg) return String(msg);
          return JSON.stringify(entry);
        }
        return String(entry);
      })
      .filter(Boolean);
  }
  if (typeof rawDetails === 'object') {
    return Object.entries(rawDetails as Record<string, unknown>).map(([key, val]) => {
      if (Array.isArray(val)) return `${key}: ${val.join(', ')}`;
      return `${key}: ${String(val)}`;
    });
  }
  return [];
}

function buildFriendlyError(status: number, body: unknown, url?: string): ApiError {
  const obj = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const errorObj =
    obj.error && typeof obj.error === 'object' ? (obj.error as Record<string, unknown>) : null;
  const rawServerMessage =
    (typeof obj.message === 'string' && obj.message) ||
    (errorObj && typeof errorObj.message === 'string' && errorObj.message) ||
    (typeof obj.error === 'string' && obj.error) ||
    '';
  const looksLikeHtml = /<!doctype|<html/i.test(rawServerMessage);
  const serverMessage = looksLikeHtml ? '' : rawServerMessage;
  const details = parseDetails(
    errorObj?.details ?? obj.details ?? errorObj?.errors ?? obj.errors ?? errorObj?.issues ?? obj.issues
  );

  if (status === 401) {
    return new ApiError(
      401,
      serverMessage || 'E-mail/senha inválidos ou sessão expirada.',
      details
    );
  }
  if (status === 403) {
    return new ApiError(
      403,
      serverMessage || 'Acesso negado. Sua conta não tem permissão para esta operação.',
      details
    );
  }
  if (status === 400) {
    return new ApiError(
      400,
      serverMessage || 'Alguns campos precisam de atenção antes de continuar.',
      details
    );
  }
  if (status === 404 || status === 405) {
    return new ApiError(
      status,
      serverMessage ||
        `Rota da API não encontrada (${status}). Verifique se a URL do servidor da 3Fácil está correta${url ? ` (${url})` : ''}.`,
      details
    );
  }
  if (status === 429) {
    return new ApiError(
      429,
      serverMessage ||
        'Muitas requisições originadas deste IP. Aguarde alguns instantes antes de tentar novamente.',
      details
    );
  }
  if (status === 503) {
    return new ApiError(
      503,
      'Serviço temporariamente indisponível. Tente novamente em instantes.',
      details
    );
  }
  if (status >= 500) {
    return new ApiError(
      status,
      serverMessage || 'Erro interno no servidor da 3Fácil. Tente novamente em instantes.',
      details
    );
  }
  return new ApiError(
    status,
    serverMessage || 'Não foi possível concluir a solicitação. Verifique a URL da API e tente novamente.',
    details
  );
}

interface FetchOptions extends RequestInit {
  skipAuth?: boolean;
  ignoreAuthError?: boolean;
  isMultipart?: boolean;
  bypassCache?: boolean;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function apiFetch<T>(path: string, options: FetchOptions = {}): Promise<T> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new ApiError(
      0,
      'Configure a URL base da API 3Fácil (ex.: https://seusite.com.br) antes de entrar.',
      []
    );
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const targetUrl = `${baseUrl}${normalizedPath}`;

  const isNativeApp =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } })
        .Capacitor?.isNativePlatform?.()
    );

  const requestUrl = isNativeApp ? targetUrl : normalizedPath;

  const method = (options.method || 'GET').toUpperCase();
  const isGet = method === 'GET';
  const token = !options.skipAuth ? getStoredToken() : null;
  const cacheKey = isGet ? `${targetUrl}::${token || ''}` : '';

  if (isGet && !options.bypassCache) {
    const cached = getResponseCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data as T;
    }
    const existing = inflightGets.get(cacheKey);
    if (existing) {
      return existing as Promise<T>;
    }
  } else if (!isGet) {
    // Qualquer mutação invalida o cache curto de GETs para manter a interface atualizada
    getResponseCache.clear();
  }

  const headers = new Headers(options.headers || {});
  if (!isNativeApp) {
    headers.set('X-Target-Api-Url', baseUrl);
  }
  if (!options.isMultipart && !headers.has('Content-Type') && options.body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const executeRequest = async (): Promise<T> => {
    let response: Response;
    try {
      response = await fetch(requestUrl, {
        ...options,
        headers,
      });
    } catch {
      throw new ApiError(
        0,
        `Não foi possível conectar ao servidor (${baseUrl}). Verifique a URL e sua conexão com a internet.`,
        []
      );
    }

    // Retry único e curto apenas em GET caso o rate limit peça espera rápida (<= 3s)
    if (response.status === 429 && isGet) {
      const retryAfterRaw = response.headers.get('retry-after');
      const retryAfterSec = retryAfterRaw ? Number(retryAfterRaw) : NaN;
      if (Number.isFinite(retryAfterSec) && retryAfterSec > 0 && retryAfterSec <= 3) {
        await sleep(retryAfterSec * 1000);
        try {
          response = await fetch(requestUrl, {
            ...options,
            headers,
          });
        } catch {
          throw new ApiError(
            0,
            `Não foi possível conectar ao servidor (${baseUrl}). Verifique sua conexão com a internet.`,
            []
          );
        }
      }
    }

    let parsedBody: unknown = null;
    const contentType = response.headers.get('content-type') || '';
    if (response.status !== 204) {
      if (contentType.includes('application/json')) {
        try {
          parsedBody = await response.json();
        } catch {
          parsedBody = null;
        }
      } else {
        try {
          const text = await response.text();
          if (text) {
            try {
              parsedBody = JSON.parse(text);
            } catch {
              if (contentType.includes('text/html') || /<!doctype|<html/i.test(text)) {
                if (response.ok) {
                  throw new ApiError(
                    response.status,
                    `O endereço ${baseUrl} retornou uma página HTML em vez de JSON da API. Verifique se a URL da API 3Fácil está correta.`,
                    []
                  );
                }
              }
              parsedBody = { message: text };
            }
          }
        } catch (err) {
          if (err instanceof ApiError) throw err;
          parsedBody = null;
        }
      }
    }

    if (!response.ok) {
      const apiErr = buildFriendlyError(response.status, parsedBody, targetUrl);
      if (response.status === 401 && !options.skipAuth && !options.ignoreAuthError) {
        clearStoredSession();
        if (unauthorizedHandler) {
          unauthorizedHandler('Sua sessão expirou. Faça login novamente para continuar.');
        }
      }
      throw apiErr;
    }

    if (isGet) {
      getResponseCache.set(cacheKey, {
        data: parsedBody,
        expiresAt: Date.now() + GET_CACHE_TTL_MS,
      });
    }

    return parsedBody as T;
  };

  if (isGet) {
    const promise = executeRequest().finally(() => {
      inflightGets.delete(cacheKey);
    });
    inflightGets.set(cacheKey, promise);
    return promise;
  }

  return executeRequest();
}

function normalizePagination<T>(
  raw: unknown,
  fallbackPage: number,
  fallbackLimit: number,
  candidateKeys: string[]
): PaginatedResult<T> {
  if (Array.isArray(raw)) {
    return {
      items: raw as T[],
      pagination: {
        page: fallbackPage,
        limit: fallbackLimit,
        total: raw.length,
        totalPages: 1,
      },
    };
  }

  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  let items: T[] = [];
  for (const key of candidateKeys) {
    if (Array.isArray(obj[key])) {
      items = obj[key] as T[];
      break;
    }
  }

  const pag = (obj.pagination && typeof obj.pagination === 'object'
    ? obj.pagination
    : obj.meta && typeof obj.meta === 'object'
      ? obj.meta
      : obj) as Record<string, unknown>;

  const page = Number(pag.page ?? fallbackPage) || fallbackPage;
  const limit = Number(pag.limit ?? fallbackLimit) || fallbackLimit;
  const total = Number(pag.total ?? pag.totalItems ?? items.length) || items.length;
  const totalPages =
    Number(pag.totalPages ?? pag.pages ?? Math.max(1, Math.ceil(total / limit))) || 1;

  const pagination: PaginationMeta = {
    page,
    limit,
    total,
    totalPages,
  };

  return { items, pagination };
}

function buildQuery(params: Record<string, string | number | boolean | undefined | null>): string {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      qs.set(key, String(value));
    }
  });
  const encoded = qs.toString();
  return encoded ? `?${encoded}` : '';
}

export interface LoginResponse {
  token: string;
  user: AuthUser;
  store?: StoreInfo;
}

export interface AuthMeResponse {
  user?: AuthUser;
  store?: StoreInfo;
  id?: string;
  email?: string;
  role?: string;
  storeId?: string;
  name?: string;
}

export const authApi = {
  async login(email: string, password: string): Promise<LoginResponse> {
    const res = await apiFetch<LoginResponse>('/api/auth/login', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ email, password }),
    });
    if (!res || !res.token || !res.user) {
      throw new ApiError(
        500,
        'Resposta inválida do servidor de autenticação (token ou usuário ausente). Verifique se a URL da API 3Fácil está correta.',
        []
      );
    }
    return res;
  },

  async me(): Promise<{ user: AuthUser; store?: StoreInfo }> {
    const res = await apiFetch<AuthMeResponse>('/api/auth/me', {
      method: 'GET',
    });
    if (res.user) {
      return { user: res.user, store: res.store };
    }
    return {
      user: {
        id: String(res.id ?? ''),
        email: String(res.email ?? ''),
        role: String(res.role ?? 'lojista'),
        storeId: String(res.storeId ?? ''),
        name: res.name,
      },
      store: res.store,
    };
  },

  async forgotPassword(email: string): Promise<{ success?: boolean; message?: string }> {
    return apiFetch<{ success?: boolean; message?: string }>('/api/auth/forgot-password', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ email, role: 'store' }),
    });
  },

  async logout(): Promise<void> {
    try {
      await apiFetch<void>('/api/auth/logout', { method: 'POST' });
    } catch {
      // Logout local prossegue mesmo se a rede falhar
    }
  },
};

export const storesApi = {
  async get(id: string): Promise<StoreInfo> {
    const res = await apiFetch<StoreInfo | { store: StoreInfo; data?: StoreInfo }>(
      `/api/stores/${encodeURIComponent(id)}`,
      { method: 'GET' }
    );
    if (res && typeof res === 'object' && 'store' in res && res.store) {
      return res.store;
    }
    if (res && typeof res === 'object' && 'data' in res && res.data) {
      return res.data;
    }
    return res as StoreInfo;
  },

  async update(id: string, payload: Partial<StoreInfo>): Promise<StoreInfo> {
    const res = await apiFetch<StoreInfo | { success?: boolean; store?: StoreInfo }>(
      `/api/stores/${encodeURIComponent(id)}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      }
    );
    if (res && typeof res === 'object' && 'store' in res && res.store) {
      return res.store;
    }
    return res as StoreInfo;
  },
};

export const dashboardApi = {
  async get(bypassCache = false): Promise<DashboardResponse> {
    return apiFetch<DashboardResponse>('/api/app/lojista/dashboard', {
      method: 'GET',
      bypassCache,
    });
  },
};

export interface ListItemsParams {
  page?: number;
  limit?: number;
  q?: string;
  status?: string;
  featured?: boolean | string;
}

export const itemsApi = {
  async list(params: ListItemsParams = {}): Promise<PaginatedResult<CatalogItem>> {
    const page = params.page ?? 1;
    const limit = params.limit ?? 20;
    const query = buildQuery({
      page,
      limit,
      q: params.q ?? '',
      status: params.status ?? '',
      featured:
        params.featured === undefined || params.featured === ''
          ? ''
          : String(params.featured),
    });
    const res = await apiFetch<unknown>(`/api/items${query}`, { method: 'GET' });
    return normalizePagination<CatalogItem>(res, page, limit, ['items', 'data', 'results']);
  },

  async get(id: string): Promise<CatalogItem> {
    const res = await apiFetch<Record<string, unknown>>(
      `/api/items/${encodeURIComponent(id)}`,
      { method: 'GET' }
    );
    if (res.item && typeof res.item === 'object') {
      return res.item as CatalogItem;
    }
    if (res.data && typeof res.data === 'object') {
      return res.data as CatalogItem;
    }
    return res as CatalogItem;
  },

  async create(payload: Record<string, unknown>): Promise<CatalogItem> {
    const res = await apiFetch<Record<string, unknown>>('/api/items', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res.item && typeof res.item === 'object') {
      return res.item as CatalogItem;
    }
    return res as CatalogItem;
  },

  async update(id: string, payload: Record<string, unknown>): Promise<CatalogItem> {
    const res = await apiFetch<Record<string, unknown>>(
      `/api/items/${encodeURIComponent(id)}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      }
    );
    if (res.item && typeof res.item === 'object') {
      return res.item as CatalogItem;
    }
    return res as CatalogItem;
  },

  async remove(id: string): Promise<void> {
    await apiFetch<void>(`/api/items/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};

export const uploadsApi = {
  async upload(file: File, storeId?: string): Promise<UploadResponse> {
    const formData = new FormData();
    formData.append('image', file);
    if (storeId) {
      formData.append('storeId', storeId);
    }
    const res = await apiFetch<Record<string, unknown>>('/api/uploads', {
      method: 'POST',
      isMultipart: true,
      body: formData,
    });
    const url = String(res.url ?? res.path ?? res.imageUrl ?? '');
    const thumbnailUrl = res.thumbnailUrl ? String(res.thumbnailUrl) : undefined;
    const filename = String(
      res.filename ??
        (url ? url.split('/').pop()?.split('?')[0] : '') ??
        file.name
    );
    return { url, thumbnailUrl, filename };
  },

  async remove(filename: string): Promise<void> {
    await apiFetch<void>(`/api/uploads/${encodeURIComponent(filename)}`, {
      method: 'DELETE',
    });
  },
};

export interface ListInboxParams {
  page?: number;
  limit?: number;
  unreadOnly?: boolean;
  q?: string;
}

export const inboxApi = {
  async list(params: ListInboxParams = {}): Promise<PaginatedResult<InboxConversation>> {
    const page = params.page ?? 1;
    const limit = params.limit ?? 20;
    const query = buildQuery({
      page,
      limit,
      unreadOnly: params.unreadOnly ? 'true' : 'false',
      q: params.q ?? '',
    });
    const res = await apiFetch<unknown>(`/api/app/lojista/inbox${query}`, {
      method: 'GET',
    });
    const normalized = normalizePagination<Record<string, unknown>>(res, page, limit, [
      'conversations',
      'threads',
      'leads',
      'items',
      'data',
    ]);
    return {
      pagination: normalized.pagination,
      items: normalized.items.map((row) => ({
        leadId: String(row.leadId ?? row.id ?? ''),
        id: String(row.id ?? row.leadId ?? ''),
        clientName: String(row.clientName ?? row.name ?? 'Cliente'),
        clientEmail: row.clientEmail ? String(row.clientEmail) : undefined,
        clientPhone: row.clientPhone ? String(row.clientPhone) : undefined,
        status: (row.status as LeadStatus) || 'novo',
        itemTitle: row.itemTitle
          ? String(row.itemTitle)
          : row.item && typeof row.item === 'object'
            ? String((row.item as Record<string, unknown>).title ?? '')
            : undefined,
        itemId: row.itemId ? String(row.itemId) : undefined,
        unreadCount: Number(row.unreadCount ?? 0),
        lastMessagePreview: String(row.lastMessagePreview ?? ''),
        lastMessageAt: String(row.lastMessageAt ?? row.updatedAt ?? row.createdAt ?? ''),
        lastChannel: row.lastChannel as MessageChannel | undefined,
      })),
    };
  },
};

export interface ListLeadsParams {
  page?: number;
  limit?: number;
  status?: string;
  q?: string;
}

export interface UpdateLeadPayload {
  status?: LeadStatus;
  notes?: string;
  appointmentStatus?: 'pendente' | 'confirmado' | 'reagendado' | string;
  preferredDate?: string;
  preferredPeriod?: string;
  preferredTime?: string;
  serviceLocationType?: string;
  appointmentNote?: string;
  notifyEmail?: boolean;
}

export const leadsApi = {
  async list(params: ListLeadsParams = {}): Promise<PaginatedResult<Lead>> {
    const page = params.page ?? 1;
    const limit = params.limit ?? 20;
    const query = buildQuery({
      paginated: 'true',
      page,
      limit,
      status: params.status ?? '',
      q: params.q ?? '',
    });
    const res = await apiFetch<unknown>(`/api/leads${query}`, {
      method: 'GET',
    });
    return normalizePagination<Lead>(res, page, limit, ['leads', 'items', 'data', 'results']);
  },

  async get(id: string): Promise<Lead> {
    const res = await apiFetch<Lead | { lead: Lead; data?: Lead }>(
      `/api/leads/${encodeURIComponent(id)}`,
      { method: 'GET' }
    );
    if (res && typeof res === 'object' && 'lead' in res && res.lead) {
      return res.lead;
    }
    if (res && typeof res === 'object' && 'data' in res && res.data) {
      return res.data;
    }
    return res as Lead;
  },

  async update(
    id: string,
    payload: UpdateLeadPayload
  ): Promise<Lead & { emailSent?: boolean }> {
    const res = await apiFetch<
      (Lead & { emailSent?: boolean }) | { lead: Lead; emailSent?: boolean }
    >(`/api/leads/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    if (res && typeof res === 'object' && 'lead' in res && res.lead) {
      return {
        ...res.lead,
        emailSent: res.emailSent,
      };
    }
    return res as Lead & { emailSent?: boolean };
  },

  async remove(id: string): Promise<void> {
    await apiFetch<void>(`/api/leads/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  async getMessages(id: string): Promise<LeadMessage[]> {
    const res = await apiFetch<unknown>(
      `/api/leads/${encodeURIComponent(id)}/messages`,
      { method: 'GET' }
    );
    if (Array.isArray(res)) return res as LeadMessage[];
    const obj = (res && typeof res === 'object' ? res : {}) as Record<string, unknown>;
    if (Array.isArray(obj.messages)) return obj.messages as LeadMessage[];
    if (Array.isArray(obj.data)) return obj.data as LeadMessage[];
    if (Array.isArray(obj.items)) return obj.items as LeadMessage[];
    return [];
  },

  async markRead(id: string): Promise<void> {
    await apiFetch<void>(`/api/leads/${encodeURIComponent(id)}/read`, {
      method: 'PATCH',
    });
  },

  async sendMessage(
    id: string,
    payload: {
      content: string;
      channel: MessageChannel;
      subject?: string;
    }
  ): Promise<LeadMessage> {
    const res = await apiFetch<
      LeadMessage | { message: LeadMessage; emailStatus?: { sent: boolean; error?: string } }
    >(`/api/leads/${encodeURIComponent(id)}/messages`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res && typeof res === 'object' && 'message' in res && res.message && typeof res.message === 'object') {
      return {
        ...(res.message as LeadMessage),
        emailStatus: res.emailStatus ?? (res.message as LeadMessage).emailStatus,
      };
    }
    return res as LeadMessage;
  },
};

export const PUSH_TOKEN_ENDPOINT = '/api/app/lojista/push-token';
const PUSH_TOKEN_STORAGE_KEY = '3facil_push_device_token';

export function getStoredPushToken(): string | null {
  try {
    return localStorage.getItem(PUSH_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredPushToken(token: string): void {
  try {
    localStorage.setItem(PUSH_TOKEN_STORAGE_KEY, token);
  } catch {
    // ignore storage errors
  }
}

export function clearStoredPushToken(): void {
  try {
    localStorage.removeItem(PUSH_TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export const notificationsApi = {
  async registerDeviceToken(payload: {
    token: string;
    platform: 'android';
    appVersion?: string;
  }): Promise<void> {
    await apiFetch<unknown>(PUSH_TOKEN_ENDPOINT, {
      method: 'POST',
      ignoreAuthError: true,
      body: JSON.stringify(payload),
    });
  },

  async unregisterDeviceToken(token: string): Promise<void> {
    await apiFetch<unknown>(PUSH_TOKEN_ENDPOINT, {
      method: 'DELETE',
      ignoreAuthError: true,
      body: JSON.stringify({ token }),
    });
  },
};
