import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import {
  BatteryCharging,
  Bell,
  BellOff,
  CheckCircle2,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  clearStoredPushToken,
  getStoredPushToken,
  notificationsApi,
} from '../../services/api';
import {
  checkLeadsNotificationPermission,
  computeEffectiveNotificationStatus,
  disableLeadsNotifications,
  NOTIFICATION_STATUS_EVENT,
  readNotificationsEnabledPref,
  requestLeadsNotificationPermission,
  type EffectiveNotificationStatus,
  type NotificationPermissionUiState,
  type NotificationStatusEventDetail,
} from '../../utils/notificationSetup';

export function NotificationSettingsCard() {
  const isNative = Capacitor.isNativePlatform();
  const [permissionState, setPermissionState] = useState<NotificationPermissionUiState>(
    isNative ? 'prompt' : 'unavailable'
  );
  const [enabledPref, setEnabledPref] = useState<boolean>(() => readNotificationsEnabledPref());
  const [isChecking, setIsChecking] = useState(isNative);
  const [isUpdating, setIsUpdating] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [feedbackTone, setFeedbackTone] = useState<'success' | 'warning' | 'neutral'>('neutral');

  const effectiveStatus: EffectiveNotificationStatus = computeEffectiveNotificationStatus(
    permissionState,
    enabledPref
  );

  const refreshStatus = useCallback(async () => {
    const currentPref = readNotificationsEnabledPref();
    setEnabledPref(currentPref);

    if (!isNative) {
      setPermissionState('unavailable');
      setIsChecking(false);
      return;
    }

    setIsChecking(true);
    try {
      const nextPerm = await checkLeadsNotificationPermission();
      setPermissionState(nextPerm);
      if (nextPerm === 'granted' && currentPref) {
        setFeedback(null);
      }
    } finally {
      setIsChecking(false);
    }
  }, [isNative]);

  useEffect(() => {
    void refreshStatus();

    const handleStatusEvent = (event: Event) => {
      const detail = (event as CustomEvent<NotificationStatusEventDetail>).detail;
      if (!detail) return;
      setPermissionState(detail.permission);
      setEnabledPref(detail.enabledPref);
    };

    window.addEventListener(NOTIFICATION_STATUS_EVENT, handleStatusEvent);

    let active = true;
    let appStateHandle: PluginListenerHandle | null = null;
    if (isNative) {
      CapacitorApp.addListener('appStateChange', ({ isActive }) => {
        if (isActive) {
          void refreshStatus();
        }
      }).then((handle) => {
        if (active) appStateHandle = handle;
        else void handle.remove();
      });
    }

    return () => {
      active = false;
      window.removeEventListener(NOTIFICATION_STATUS_EVENT, handleStatusEvent);
      void appStateHandle?.remove();
    };
  }, [isNative, refreshStatus]);

  async function handleEnable() {
    setIsUpdating(true);
    setFeedback(null);
    try {
      const result = await requestLeadsNotificationPermission();
      setPermissionState(result.state);
      setEnabledPref(true);

      if (result.effectiveStatus === 'enabled') {
        setFeedbackTone('success');
        setFeedback('Notificações ativadas. Você receberá avisos de novos leads.');
      } else if (result.needsSystemSettings) {
        setFeedbackTone('warning');
        setFeedback(
          'A permissão está bloqueada pelo celular. Abra Configurações do celular → Apps → 3Fácil Lojista → Notificações e libere os avisos.'
        );
      } else {
        setFeedbackTone('neutral');
        setFeedback('As notificações ainda não foram liberadas no celular.');
      }
    } finally {
      setIsUpdating(false);
    }
  }

  async function handleDisable() {
    setIsUpdating(true);
    setFeedback(null);
    try {
      const result = await disableLeadsNotifications({
        getStoredToken: getStoredPushToken,
        unregisterServerToken: (tok) => notificationsApi.unregisterDeviceToken(tok),
        clearStoredToken: clearStoredPushToken,
      });
      setPermissionState(result.state);
      setEnabledPref(false);
      setFeedbackTone('neutral');
      setFeedback(
        'Notificações desativadas neste aparelho. Você pode ativar novamente a qualquer momento.'
      );
    } finally {
      setIsUpdating(false);
    }
  }

  const isEnabled = effectiveStatus === 'enabled';
  const isBlocked = effectiveStatus === 'blocked';

  return (
    <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 brand-card p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <span
            className="h-7 w-7 rounded-lg brand-badge inline-flex items-center justify-center shrink-0 mt-0.5"
            aria-hidden="true"
          >
            {isEnabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Notificações no Celular
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Receba avisos de novos leads mesmo com o aplicativo fechado.
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-semibold shrink-0 ${
            isChecking
              ? 'border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              : isEnabled
                ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                : isBlocked
                  ? 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          {isChecking ? (
            <>
              <Loader2 className="h-3 w-3 animate-spin" />
              <span>Verificando...</span>
            </>
          ) : isEnabled ? (
            <>
              <CheckCircle2 className="h-3 w-3" />
              <span>Ativado</span>
            </>
          ) : isBlocked ? (
            <>
              <BellOff className="h-3 w-3" />
              <span>Bloqueado no celular</span>
            </>
          ) : (
            <>
              <BellOff className="h-3 w-3" />
              <span>Desativado</span>
            </>
          )}
        </span>
      </div>

      {/* Controle claro para ativar ou desativar a qualquer momento */}
      {isNative ? (
        <div className="rounded-xl border border-slate-200/80 dark:border-slate-700/80 brand-card-strong p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              Avisos de novos leads
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              {isEnabled
                ? 'Estado atual: ativado neste aparelho.'
                : isBlocked
                  ? 'Estado atual: bloqueado nas configurações do celular.'
                  : 'Estado atual: desativado neste aparelho.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              role="switch"
              aria-checked={isEnabled}
              aria-label={isEnabled ? 'Desativar notificações' : 'Ativar notificações'}
              disabled={isUpdating || isChecking}
              onClick={() => void (isEnabled ? handleDisable() : handleEnable())}
              className={`min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all disabled:opacity-60 ${
                isEnabled
                  ? 'border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700'
                  : 'brand-btn'
              }`}
            >
              {isUpdating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : isEnabled ? (
                <BellOff className="h-4 w-4" />
              ) : (
                <Bell className="h-4 w-4" />
              )}
              <span>
                {isUpdating
                  ? isEnabled
                    ? 'Desativando...'
                    : 'Ativando...'
                  : isEnabled
                    ? 'Desativar notificações'
                    : 'Ativar notificações'}
              </span>
            </button>

            <button
              type="button"
              disabled={isChecking || isUpdating}
              onClick={() => void refreshStatus()}
              aria-label="Atualizar status das notificações"
              className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-60 transition-colors"
            >
              <RefreshCw className={`h-4 w-4 ${isChecking ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200/80 dark:border-slate-700/80 brand-card-strong p-3.5 space-y-2">
          <p className="text-xs text-slate-600 dark:text-slate-400">
            As notificações push e o botão para ativar ou desativar funcionam no aplicativo Android
            instalado no celular.
          </p>
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className={`rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${
            feedbackTone === 'success'
              ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200'
              : feedbackTone === 'warning'
                ? 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200'
          }`}
        >
          {feedback}
        </div>
      )}

      {isNative && isBlocked && !feedback && (
        <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
          A permissão foi bloqueada pelo sistema do celular. Para liberar os avisos, abra{' '}
          <strong>Configurações do celular → Apps → 3Fácil Lojista → Notificações</strong> e
          ative as notificações. Depois, toque no botão de atualizar ao lado.
        </div>
      )}

      {/* Orientação de bateria */}
      <div className="rounded-xl border border-slate-200/80 dark:border-slate-700/80 brand-stage-tile p-3.5 flex items-start gap-3">
        <BatteryCharging
          className="h-4 w-4 shrink-0 mt-0.5 brand-text"
          aria-hidden="true"
        />
        <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
          <strong className="font-semibold text-slate-900 dark:text-white">Dica de bateria:</strong>{' '}
          se o aviso não chegar com o aplicativo fechado, deixe a bateria do aplicativo{' '}
          <strong>sem restrições</strong> nas configurações do celular{' '}
          <span className="text-slate-600 dark:text-slate-400">
            (Configurações → Apps → 3Fácil Lojista → Bateria → Sem restrições).
          </span>
        </p>
      </div>
    </section>
  );
}
