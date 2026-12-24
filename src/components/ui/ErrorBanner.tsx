import { AlertTriangle, X } from 'lucide-react';
import { ApiError } from '../../services/api';

interface ErrorBannerProps {
  error: unknown;
  onRetry?: () => void;
  onDismiss?: () => void;
}

export function ErrorBanner({ error, onRetry, onDismiss }: ErrorBannerProps) {
  if (!error) return null;

  const message =
    error instanceof ApiError
      ? error.message
      : error instanceof Error
        ? error.message
        : String(error);

  const details = error instanceof ApiError ? error.details : [];

  return (
    <div
      role="alert"
      className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/70 px-4 py-3 text-sm text-rose-900 dark:text-rose-200"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" aria-hidden="true" />
          <div className="min-w-0">
            <p className="font-medium leading-snug">{message}</p>
            {details.length > 0 && (
              <ul className="mt-1.5 list-disc pl-4 space-y-0.5 text-xs text-rose-800 dark:text-rose-300">
                {details.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="min-h-[36px] rounded-lg border border-rose-300 dark:border-rose-800 bg-white dark:bg-rose-900 px-3 py-1.5 text-xs font-medium text-rose-800 dark:text-rose-100 hover:bg-rose-100 dark:hover:bg-rose-800 transition-colors whitespace-nowrap shrink-0"
            >
              Tentar novamente
            </button>
          )}
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Fechar aviso"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
