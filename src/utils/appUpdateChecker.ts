import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

export const LATEST_RELEASE_API_URL =
  'https://api.github.com/repos/site3facil-a11y/3facil-download/releases/latest';
export const LATEST_APK_DOWNLOAD_URL =
  'https://github.com/site3facil-a11y/3facil-download/releases/latest/download/3facil-lojista.apk';
export const DOWNLOAD_PAGE_URL = 'https://site3facil-a11y.github.io/3facil-download/';
export const FALLBACK_APP_VERSION = '1.6.8';

const REQUEST_TIMEOUT_MS = 7000;

export interface AppUpdateInfo {
  currentVersion: string;
  latestVersion: string;
  releaseTag: string;
  downloadUrl: string;
  pageUrl: string;
}

interface GitHubLatestReleasePayload {
  tag_name?: string;
  draft?: boolean;
  prerelease?: boolean;
}

export function normalizeVersion(raw: string): string {
  return raw.trim().replace(/^v/i, '');
}

function parseVersionParts(raw: string): number[] | null {
  const core = normalizeVersion(raw).split(/[-+]/)[0]?.trim() || '';
  if (!core) return null;
  const segments = core.split('.');
  if (segments.length < 2) return null;

  const numbers: number[] = [];
  for (const seg of segments) {
    if (!/^\d+$/.test(seg)) return null;
    numbers.push(Number(seg));
  }
  return numbers;
}

export function isNewerVersion(latestRaw: string, currentRaw: string): boolean {
  const latestParts = parseVersionParts(latestRaw);
  const currentParts = parseVersionParts(currentRaw);
  if (!latestParts || !currentParts) return false;

  const maxLen = Math.max(latestParts.length, currentParts.length);
  for (let i = 0; i < maxLen; i++) {
    const a = latestParts[i] ?? 0;
    const b = currentParts[i] ?? 0;
    if (a > b) return true;
    if (a < b) return false;
  }
  return false;
}

async function getInstalledAppVersion(): Promise<string> {
  if (Capacitor.isNativePlatform()) {
    try {
      const info = await CapacitorApp.getInfo();
      if (info.version && info.version.trim()) {
        return normalizeVersion(info.version);
      }
    } catch {
      // Fallback to bundled version below.
    }
  }
  return FALLBACK_APP_VERSION;
}

let cachedSessionCheck: Promise<AppUpdateInfo | null> | null = null;

/**
 * Checks GitHub latest release at most once per app open.
 * Fails silently on network errors, timeouts, or invalid responses.
 */
export function checkForAppUpdateOnce(): Promise<AppUpdateInfo | null> {
  if (cachedSessionCheck) return cachedSessionCheck;

  cachedSessionCheck = (async (): Promise<AppUpdateInfo | null> => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const [currentVersion, response] = await Promise.all([
        getInstalledAppVersion(),
        fetch(LATEST_RELEASE_API_URL, {
          method: 'GET',
          cache: 'no-store',
          signal: controller.signal,
          headers: {
            Accept: 'application/vnd.github+json',
          },
        }),
      ]);

      if (!response.ok) return null;

      const data = (await response.json()) as GitHubLatestReleasePayload;
      if (!data || data.draft || data.prerelease || typeof data.tag_name !== 'string') {
        return null;
      }

      const releaseTag = data.tag_name.trim();
      const latestVersion = normalizeVersion(releaseTag);
      if (!isNewerVersion(latestVersion, currentVersion)) {
        return null;
      }

      return {
        currentVersion,
        latestVersion,
        releaseTag,
        downloadUrl: LATEST_APK_DOWNLOAD_URL,
        pageUrl: DOWNLOAD_PAGE_URL,
      };
    } catch {
      return null;
    } finally {
      window.clearTimeout(timeoutId);
    }
  })();

  return cachedSessionCheck;
}
