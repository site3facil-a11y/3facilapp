const API_OVERRIDE_KEY = '3facil_api_url_override';

export function normalizeApiUrl(rawUrl: string): string {
  let cleaned = rawUrl.trim().replace(/\/+$/, '');
  if (!cleaned) return '';

  if (!/^https?:\/\//i.test(cleaned)) {
    const isLocal = /^(localhost|127\.0\.0\.1|0\.0\.0\.0)(:|\/|$)/i.test(cleaned);
    cleaned = `${isLocal ? 'http' : 'https'}://${cleaned}`;
  }

  // Se o usuário colou .../api no final, remove para evitar /api/api/...
  cleaned = cleaned.replace(/\/api$/i, '').replace(/\/+$/, '');
  return cleaned;
}

export function getEnvApiUrl(): string {
  const raw = import.meta.env.VITE_API_URL;
  if (typeof raw === 'string' && raw.trim() && raw.trim() !== 'MY_API_URL') {
    return normalizeApiUrl(raw);
  }
  return '';
}

const DEFAULT_API_BASE_URL = 'https://www.3facil.com';

export function getApiBaseUrl(): string {
  const envUrl = getEnvApiUrl();
  if (envUrl) return envUrl;
  try {
    const override = localStorage.getItem(API_OVERRIDE_KEY);
    if (override && override.trim()) {
      return normalizeApiUrl(override);
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_API_BASE_URL;
}

export function setApiUrlOverride(url: string): void {
  try {
    const cleaned = normalizeApiUrl(url);
    if (!cleaned) {
      localStorage.removeItem(API_OVERRIDE_KEY);
    } else {
      localStorage.setItem(API_OVERRIDE_KEY, cleaned);
    }
  } catch {
    // ignore storage errors
  }
}
