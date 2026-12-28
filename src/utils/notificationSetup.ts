import { Capacitor } from '@capacitor/core';
import { PushNotifications, type Channel } from '@capacitor/push-notifications';

export const PROMPT_HANDLED_STORAGE_KEY = '3facil_push_prompt_handled';
export const NOTIFICATIONS_ENABLED_PREF_KEY = '3facil_push_enabled_pref';
export const ANDROID_LEADS_CHANNEL_ID = 'leads_novos';
export const NOTIFICATION_COLOR_3FACIL = '#3849EF';
export const NOTIFICATION_STATUS_EVENT = '3facil:notification-status-changed';

export type NotificationPermissionUiState =
  | 'granted'
  | 'denied'
  | 'prompt'
  | 'unavailable';

export type EffectiveNotificationStatus = 'enabled' | 'disabled' | 'blocked';

export interface NotificationStatusEventDetail {
  permission: NotificationPermissionUiState;
  enabledPref: boolean;
  effectiveStatus: EffectiveNotificationStatus;
}

/**
 * Canal de alta importância para leads novos.
 * A propriedade `sound` é omitida de propósito: no plugin Capacitor Android,
 * qualquer string em `sound` busca um arquivo em `res/raw/`, o que silenciaria
 * o canal quando não há áudio customizado. Sem `sound`, o Android usa o som
 * padrão de notificação (também configurado explicitamente em MainActivity.java).
 */
export const ANDROID_LEADS_CHANNEL_CONFIG: Channel = {
  id: ANDROID_LEADS_CHANNEL_ID,
  name: 'Novas propostas',
  description: 'Avisos quando chegar uma proposta nova na sua loja.',
  importance: 4,
  visibility: 1,
  vibration: true,
  lights: true,
  lightColor: NOTIFICATION_COLOR_3FACIL,
};

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function getSafeStorage(): StorageLike | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function readPromptHandled(storage: StorageLike | null = getSafeStorage()): boolean {
  try {
    return storage?.getItem(PROMPT_HANDLED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function markPromptHandled(storage: StorageLike | null = getSafeStorage()): void {
  try {
    storage?.setItem(PROMPT_HANDLED_STORAGE_KEY, 'true');
  } catch {
    // ignore storage errors
  }
}

export function readNotificationsEnabledPref(
  storage: StorageLike | null = getSafeStorage()
): boolean {
  try {
    const raw = storage?.getItem(NOTIFICATIONS_ENABLED_PREF_KEY);
    if (raw === 'false') return false;
    return true;
  } catch {
    return true;
  }
}

export function writeNotificationsEnabledPref(
  enabled: boolean,
  storage: StorageLike | null = getSafeStorage()
): void {
  try {
    storage?.setItem(NOTIFICATIONS_ENABLED_PREF_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

export function mapPermissionState(raw: string | undefined): NotificationPermissionUiState {
  if (raw === 'granted') return 'granted';
  if (raw === 'denied') return 'denied';
  if (raw === 'prompt' || raw === 'prompt-with-rationale') return 'prompt';
  return 'unavailable';
}

export function computeEffectiveNotificationStatus(
  permissionState: NotificationPermissionUiState,
  enabledPref: boolean
): EffectiveNotificationStatus {
  if (permissionState === 'denied') return 'blocked';
  if (!enabledPref) return 'disabled';
  if (permissionState === 'granted') return 'enabled';
  return 'disabled';
}

export function shouldShowInitialPermissionPrompt(
  rawPermissionState: string | undefined,
  promptAlreadyHandled: boolean,
  enabledPref: boolean = true
): boolean {
  if (promptAlreadyHandled || !enabledPref) return false;
  return rawPermissionState === 'prompt' || rawPermissionState === 'prompt-with-rationale';
}

export function emitNotificationStatusChanged(detail: NotificationStatusEventDetail): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(
      new CustomEvent<NotificationStatusEventDetail>(NOTIFICATION_STATUS_EVENT, {
        detail,
      })
    );
  } catch {
    // ignore event dispatch errors
  }
}

export async function ensureLeadsNotificationChannel(
  isNative: boolean = Capacitor.isNativePlatform(),
  createChannelFn: (channel: Channel) => Promise<void> = (channel) =>
    PushNotifications.createChannel(channel)
): Promise<boolean> {
  if (!isNative) return false;
  try {
    await createChannelFn(ANDROID_LEADS_CHANNEL_CONFIG);
    return true;
  } catch {
    return false;
  }
}

export async function checkLeadsNotificationPermission(
  isNative: boolean = Capacitor.isNativePlatform(),
  checkPermissionsFn: () => Promise<{ receive: string }> = () =>
    PushNotifications.checkPermissions()
): Promise<NotificationPermissionUiState> {
  if (!isNative) return 'unavailable';
  try {
    const result = await checkPermissionsFn();
    return mapPermissionState(result?.receive);
  } catch {
    return 'unavailable';
  }
}

export interface RequestPermissionResult {
  state: NotificationPermissionUiState;
  effectiveStatus: EffectiveNotificationStatus;
  registered: boolean;
  needsSystemSettings: boolean;
}

export async function requestLeadsNotificationPermission(deps?: {
  isNative?: boolean;
  storage?: StorageLike | null;
  createChannel?: (channel: Channel) => Promise<void>;
  checkPermissions?: () => Promise<{ receive: string }>;
  requestPermissions?: () => Promise<{ receive: string }>;
  register?: () => Promise<void>;
}): Promise<RequestPermissionResult> {
  const isNative = deps?.isNative ?? Capacitor.isNativePlatform();
  const storage = deps?.storage ?? getSafeStorage();
  if (!isNative) {
    return {
      state: 'unavailable',
      effectiveStatus: 'disabled',
      registered: false,
      needsSystemSettings: false,
    };
  }

  await ensureLeadsNotificationChannel(true, deps?.createChannel);
  markPromptHandled(storage);
  writeNotificationsEnabledPref(true, storage);

  let state: NotificationPermissionUiState = 'unavailable';
  let registered = false;

  try {
    const currentState = await checkLeadsNotificationPermission(true, deps?.checkPermissions);
    if (currentState === 'granted') {
      state = 'granted';
    } else {
      const requestFn = deps?.requestPermissions ?? (() => PushNotifications.requestPermissions());
      const result = await requestFn();
      state = mapPermissionState(result?.receive);
    }

    if (state === 'granted') {
      const registerFn = deps?.register ?? (() => PushNotifications.register());
      await registerFn();
      registered = true;
    }
  } catch {
    state = 'denied';
  }

  const effectiveStatus = computeEffectiveNotificationStatus(state, true);
  emitNotificationStatusChanged({
    permission: state,
    enabledPref: true,
    effectiveStatus,
  });

  return {
    state,
    effectiveStatus,
    registered,
    needsSystemSettings: state === 'denied',
  };
}

export interface DisableNotificationsResult {
  state: NotificationPermissionUiState;
  effectiveStatus: EffectiveNotificationStatus;
  unregistered: boolean;
}

export async function disableLeadsNotifications(deps?: {
  isNative?: boolean;
  storage?: StorageLike | null;
  checkPermissions?: () => Promise<{ receive: string }>;
  unregister?: () => Promise<void>;
  getStoredToken?: () => string | null;
  unregisterServerToken?: (token: string) => Promise<void>;
  clearStoredToken?: () => void;
}): Promise<DisableNotificationsResult> {
  const isNative = deps?.isNative ?? Capacitor.isNativePlatform();
  const storage = deps?.storage ?? getSafeStorage();

  markPromptHandled(storage);
  writeNotificationsEnabledPref(false, storage);

  let unregistered = false;

  const storedToken = deps?.getStoredToken ? deps.getStoredToken() : null;
  if (storedToken) {
    try {
      await deps?.unregisterServerToken?.(storedToken);
      unregistered = true;
    } catch {
      // Offline or unavailable: keep local preference disabled regardless.
    }
    try {
      deps?.clearStoredToken?.();
    } catch {
      // ignore storage errors
    }
  }

  if (isNative) {
    try {
      const unregisterFn = deps?.unregister ?? (() => PushNotifications.unregister());
      await unregisterFn();
      unregistered = true;
    } catch {
      // Ignore if plugin does not support unregister on current state.
    }
  }

  const permission = isNative
    ? await checkLeadsNotificationPermission(true, deps?.checkPermissions)
    : 'unavailable';
  const effectiveStatus = computeEffectiveNotificationStatus(permission, false);

  emitNotificationStatusChanged({
    permission,
    enabledPref: false,
    effectiveStatus,
  });

  return {
    state: permission,
    effectiveStatus,
    unregistered,
  };
}
