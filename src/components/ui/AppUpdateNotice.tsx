import { Download } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useBackHandler } from '../../utils/androidBackStack';
import { checkForAppUpdateOnce, type AppUpdateInfo } from '../../utils/appUpdateChecker';

export function AppUpdateNotice() {
  const [updateInfo, setUpdateInfo] = useState<AppUpdateInfo | null>(null);
  const [dismissed, setDismissed] = useState(false);

  const isVisible = Boolean(updateInfo && !dismissed);
  useBackHandler(isVisible, () => setDismissed(true));

  useEffect(() => {
    let active = true;
    checkForAppUpdateOnce().then((info) => {
      if (active && info) {
        setUpdateInfo(info);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  if (!isVisible || !updateInfo) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-update-title"
    >
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800/70 flex items-center justify-center shrink-0">
            <Download className="h-5 w-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2
              id="app-update-title"
              className="font-display text-base font-semibold text-slate-900 dark:text-white"
            >
              Atualização disponível
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Uma nova versão do aplicativo{' '}
              <span className="font-semibold text-slate-900 dark:text-white">
                3Fácil Lojista (v{updateInfo.latestVersion})
              </span>{' '}
              está disponível para download.
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Versão instalada: v{updateInfo.currentVersion}
            </p>
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="min-h-[42px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            Agora não
          </button>
          <a
            href={updateInfo.downloadUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Atualizar</span>
          </a>
        </div>
      </div>
    </div>
  );
}
