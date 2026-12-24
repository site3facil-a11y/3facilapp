import { useEffect, useRef } from 'react';

export const PULL_REFRESH_EVENT = '3facil:pull-refresh';

export function dispatchPullRefresh(): void {
  window.dispatchEvent(new CustomEvent(PULL_REFRESH_EVENT));
}

export function usePullRefreshListener(onRefresh: () => void): void {
  const ref = useRef(onRefresh);
  ref.current = onRefresh;

  useEffect(() => {
    const handler = () => ref.current();
    window.addEventListener(PULL_REFRESH_EVENT, handler);
    return () => window.removeEventListener(PULL_REFRESH_EVENT, handler);
  }, []);
}
