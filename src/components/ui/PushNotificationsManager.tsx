import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import {
  PushNotifications,
  type ActionPerformed,
  type PushNotificationSchema,
  type Token,
} from '@capacitor/push-notifications';
import { Bell, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { notificationsApi, setStoredPushToken } from '../../services/api';
import { useBackHandler } from '../../utils/androidBackStack';
import {
  ensureLeadsNotificationChannel,
  markPromptHandled,
  NOTIFICATION_STATUS_EVENT,
  readNotificationsEnabledPref,
  readPromptHandled,
  requestLeadsNotificationPermission,
  shouldShowInitialPermissionPrompt,
  type NotificationStatusEventDetail,
} from '../../utils/notificationSetup';

const BANNER_AUTO_HIDE_MS = 6000;

interface ForegroundBanner {
  id: string;
  title: string;
  body: string;
  leadId: string | null;
}

interface PushNotificationsManagerProps {
  onOpenProposals: (leadId?: string | null) => void;
}

function extractLeadId(data: unknown): string | null {
  if (!data || typeof data !== 'object') return null;
  const record = data as Record<string, unknown>;
  const candidates = [
    record.leadId,
    record.lead_id,
    record.proposalId,
    record.proposal_id,
    record.propostaId,
    record.proposta_id,
    record.id,
  ];
  for (const val of candidates) {
    if (typeof val === 'string' && val.trim()) return val.trim();
    if (typeof val === 'number' && Number.isFinite(val)) return String(val);
  }
  return null;
}

async function getAppVersionSafe(): Promise<string | undefined> {
  try {
    const info = await CapacitorApp.getInfo();
    return info.version?.trim() || undefined;
  } catch {
    return undefined;
  }
}

export function PushNotificationsManager({ onOpenProposals }: PushNotificationsManagerProps) {
  const { user, token } = useAuth();
  const [showPermissionPrompt, setShowPermissionPrompt] = useState(false);
  const [isRequesting, setIsRequesting] = useState(false);
  const [banner, setBanner] = useState<ForegroundBanner | null>(null);

  const onOpenProposalsRef = useRef(onOpenProposals);
  onOpenProposalsRef.current = onOpenProposals;

  const lastSentKeyRef = useRef<string | null>(null);
  const pendingTokenRef = useRef<string | null>(null);
  const pendingActionLeadIdRef = useRef<string | null | undefined>(undefined);
  const bannerTimerRef = useRef<number | null>(null);
  const userIdRef = useRef<string | null>(user?.id ?? null);
  userIdRef.current = user?.id ?? null;
  const authTokenRef = useRef<string | null>(token ?? null);
  authTokenRef.current = token ?? null;

  const dismissPrompt = useCallback(() => {
    markPromptHandled();
    setShowPermissionPrompt(false);
  }, []);

  useBackHandler(showPermissionPrompt, dismissPrompt);

  const dismissBanner = useCallback(() => {
    if (bannerTimerRef.current !== null) {
      window.clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = null;
    }
    setBanner(null);
  }, []);

  const syncTokenWithServer = useCallback(async (deviceToken: string) => {
    if (!readNotificationsEnabledPref()) {
      pendingTokenRef.current = null;
      return;
    }

    const cleanToken = deviceToken.trim();
    const uid = userIdRef.current;
    const authToken = authTokenRef.current;
    if (!cleanToken) return;

    if (!uid || !authToken) {
      pendingTokenRef.current = cleanToken;
      return;
    }

    const dedupeKey = `${uid}::${cleanToken}`;
    if (lastSentKeyRef.current === dedupeKey) return;

    try {
      const appVersion = await getAppVersionSafe();
      await notificationsApi.registerDeviceToken({
        token: cleanToken,
        platform: 'android',
        appVersion,
      });
      setStoredPushToken(cleanToken);
      lastSentKeyRef.current = dedupeKey;
      pendingTokenRef.current = null;
    } catch {
      // Fail silently if the backend route is unavailable or offline;
      // the next app open will retry automatically.
    }
  }, []);

  // Reage imediatamente quando o lojista ativa/desativa notificações nas configurações da loja.
  useEffect(() => {
    const handleStatusChange = (event: Event) => {
      const detail = (event as CustomEvent<NotificationStatusEventDetail>).detail;
      if (!detail) return;
      if (!detail.enabledPref) {
        lastSentKeyRef.current = null;
        pendingTokenRef.current = null;
        dismissBanner();
      }
    };

    window.addEventListener(NOTIFICATION_STATUS_EVENT, handleStatusChange);
    return () => {
      window.removeEventListener(NOTIFICATION_STATUS_EVENT, handleStatusChange);
    };
  }, [dismissBanner]);

  // Setup inicial executado na abertura do aplicativo, mesmo ANTES do login:
  // garante o canal leads_novos e pede permissão na primeira abertura.
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let active = true;
    const handles: PluginListenerHandle[] = [];

    const setup = async () => {
      try {
        await ensureLeadsNotificationChannel();
        if (!active) return;

        const regHandle = await PushNotifications.addListener('registration', (t: Token) => {
          if (!active || !t?.value) return;
          void syncTokenWithServer(t.value);
        });
        handles.push(regHandle);

        const errHandle = await PushNotifications.addListener('registrationError', () => {
          // Silent failure (e.g. missing google-services.json during local builds).
        });
        handles.push(errHandle);

        const receivedHandle = await PushNotifications.addListener(
          'pushNotificationReceived',
          (notification: PushNotificationSchema) => {
            if (!active || !readNotificationsEnabledPref()) return;
            const title = notification.title?.trim() || 'Nova proposta recebida';
            const body = notification.body?.trim() || 'Toque para abrir a tela de propostas.';
            const leadId = extractLeadId(notification.data);

            if (bannerTimerRef.current !== null) {
              window.clearTimeout(bannerTimerRef.current);
            }

            setBanner({
              id: `${Date.now()}`,
              title,
              body,
              leadId,
            });

            bannerTimerRef.current = window.setTimeout(() => {
              setBanner(null);
              bannerTimerRef.current = null;
            }, BANNER_AUTO_HIDE_MS);
          }
        );
        handles.push(receivedHandle);

        const actionHandle = await PushNotifications.addListener(
          'pushNotificationActionPerformed',
          (action: ActionPerformed) => {
            if (!active) return;
            const leadId = extractLeadId(action.notification?.data);
            if (userIdRef.current && authTokenRef.current) {
              onOpenProposalsRef.current(leadId);
            } else {
              pendingActionLeadIdRef.current = leadId;
            }
          }
        );
        handles.push(actionHandle);

        const perm = await PushNotifications.checkPermissions();
        if (!active) return;

        const enabledPref = readNotificationsEnabledPref();
        if (perm.receive === 'granted' && enabledPref) {
          await PushNotifications.register();
        } else if (
          shouldShowInitialPermissionPrompt(perm.receive, readPromptHandled(), enabledPref)
        ) {
          setShowPermissionPrompt(true);
        }
      } catch {
        // Silent failure; app proceeds normally without crashing.
      }
    };

    void setup();

    return () => {
      active = false;
      if (bannerTimerRef.current !== null) {
        window.clearTimeout(bannerTimerRef.current);
        bannerTimerRef.current = null;
      }
      for (const h of handles) {
        void h.remove();
      }
    };
  }, [syncTokenWithServer]);

  // Assim que o lojista fizer login, sincroniza eventual token recebido antes do login
  // e garante o registro quando a permissão já estiver concedida e o aviso estiver ativado.
  useEffect(() => {
    if (!token || !user || !Capacitor.isNativePlatform()) return;

    if (pendingActionLeadIdRef.current !== undefined) {
      const leadId = pendingActionLeadIdRef.current;
      pendingActionLeadIdRef.current = undefined;
      onOpenProposalsRef.current(leadId);
    }

    if (!readNotificationsEnabledPref()) return;

    if (pendingTokenRef.current) {
      void syncTokenWithServer(pendingTokenRef.current);
    }

    void (async () => {
      try {
        const perm = await PushNotifications.checkPermissions();
        if (perm.receive === 'granted' && readNotificationsEnabledPref()) {
          await PushNotifications.register();
        }
      } catch {
        // Silent failure.
      }
    })();
  }, [token, user?.id, syncTokenWithServer]);

  async function handleEnableNotifications() {
    setIsRequesting(true);
    try {
      await requestLeadsNotificationPermission();
    } finally {
      setShowPermissionPrompt(false);
      setIsRequesting(false);
    }
  }

  return (
    <>
      {showPermissionPrompt && (
        <div
          className="fixed inset-0 z-[65] flex items-center justify-center bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="push-permission-title"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card shadow-2xl p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-xl brand-badge flex items-center justify-center shrink-0">
                <Bell className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2
                  id="push-permission-title"
                  className="font-display text-base font-semibold text-slate-900 dark:text-white"
                >
                  Avisos de novas propostas
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Ative as notificações para receber um aviso no celular sempre que chegar uma
                  proposta nova na sua loja.
                </p>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={isRequesting}
                onClick={dismissPrompt}
                className="min-h-[42px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-60 transition-colors"
              >
                Agora não
              </button>
              <button
                type="button"
                disabled={isRequesting}
                onClick={handleEnableNotifications}
                className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl brand-btn px-4 py-2 text-sm font-semibold disabled:opacity-60 transition-all"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                <span>Ativar avisos</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {banner && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-3 inset-x-3 z-[80] mx-auto max-w-md rounded-2xl border brand-border brand-card shadow-lg px-3.5 py-3 flex items-start gap-3"
        >
          <button
            type="button"
            onClick={() => {
              const targetLeadId = banner.leadId;
              dismissBanner();
              onOpenProposalsRef.current(targetLeadId);
            }}
            className="flex-1 flex items-start gap-3 text-left min-w-0"
          >
            <span className="h-9 w-9 rounded-xl brand-badge flex items-center justify-center shrink-0 mt-0.5">
              <Bell className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-slate-900 dark:text-white truncate">
                {banner.title}
              </span>
              <span className="block text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                {banner.body}
              </span>
            </span>
          </button>
          <button
            type="button"
            onClick={dismissBanner}
            aria-label="Fechar aviso"
            className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </>
  );
}
