import {
  ArrowDown,
  ExternalLink,
  Kanban,
  LayoutDashboard,
  Loader2,
  LogOut,
  MessageSquare,
  Moon,
  Package,
  Store,
  Sun,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getStoreConfig } from '../../config/storeModels';
import { useAuth } from '../../context/AuthContext';
import { useViewport } from '../../context/ViewportContext';
import { clearApiCache } from '../../services/api';
import { getPublicStoreUrl } from '../../utils/formatters';
import { dispatchPullRefresh } from '../../utils/pullRefresh';
import { getStoreBrandTheme } from '../../utils/storeTheme';
import { BrandMark } from '../ui/BrandMark';
import { PWAInstallButton } from '../ui/PWAInstallButton';

export type AppTab = 'dashboard' | 'mensagens' | 'crm' | 'anuncios' | 'loja';

interface AppShellProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  children: React.ReactNode;
}

export function AppShell({ activeTab, onSelectTab, children }: AppShellProps) {
  const { user, store, unreadMessages, logout, refreshStoreOverview } = useAuth();
  const { isMobileLayout, theme, toggleTheme } = useViewport();
  const storeCfg = getStoreConfig(store?.type);
  const publicStoreUrl = getPublicStoreUrl(store?.slug);
  const brandTheme = useMemo(() => getStoreBrandTheme(store), [store]);

  useEffect(() => {
    const root = document.documentElement;
    const keys = Object.keys(brandTheme.cssVars);
    for (const key of keys) {
      root.style.setProperty(key, brandTheme.cssVars[key]);
    }
    return () => {
      for (const key of keys) {
        root.style.removeProperty(key);
      }
    };
  }, [brandTheme]);

  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const touchStartYRef = useRef<number | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);

  const PULL_THRESHOLD = 68;

  function canStartPull(target: EventTarget | null): boolean {
    if (isRefreshing || !isMobileLayout) return false;
    if (window.scrollY > 2) return false;
    if (target instanceof HTMLElement && target.closest('[role="dialog"], textarea, input, select')) {
      return false;
    }
    const parentScroll = mainRef.current?.closest('.overflow-y-auto');
    if (parentScroll && parentScroll.scrollTop > 2) return false;
    return true;
  }

  function handleTouchStart(e: React.TouchEvent<HTMLElement>) {
    if (!canStartPull(e.target)) {
      touchStartYRef.current = null;
      return;
    }
    touchStartYRef.current = e.touches[0]?.clientY ?? null;
  }

  function handleTouchMove(e: React.TouchEvent<HTMLElement>) {
    if (touchStartYRef.current === null || isRefreshing) return;
    const currentY = e.touches[0]?.clientY ?? touchStartYRef.current;
    const delta = currentY - touchStartYRef.current;
    if (delta > 0 && window.scrollY <= 2) {
      setPullDistance(Math.min(delta * 0.45, 92));
    } else if (delta < -6) {
      touchStartYRef.current = null;
      setPullDistance(0);
    }
  }

  async function handleTouchEnd() {
    if (touchStartYRef.current === null) return;
    touchStartYRef.current = null;
    if (pullDistance >= PULL_THRESHOLD && !isRefreshing) {
      setIsRefreshing(true);
      setPullDistance(52);
      try {
        clearApiCache();
        dispatchPullRefresh();
        await refreshStoreOverview();
      } finally {
        window.setTimeout(() => {
          setIsRefreshing(false);
          setPullDistance(0);
        }, 350);
      }
    } else {
      setPullDistance(0);
    }
  }

  const navItems: Array<{
    id: AppTab;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'dashboard', label: 'Dashboard', shortLabel: 'Início', icon: LayoutDashboard },
    {
      id: 'mensagens',
      label: 'Mensagens',
      shortLabel: 'Mensagens',
      icon: MessageSquare,
      badge: unreadMessages > 0 ? unreadMessages : undefined,
    },
    { id: 'crm', label: 'CRM', shortLabel: 'CRM', icon: Kanban },
    { id: 'anuncios', label: 'Anúncios', shortLabel: 'Anúncios', icon: Package },
    { id: 'loja', label: 'Minha Loja', shortLabel: 'Loja', icon: Store },
  ];

  const activeLabel = navItems.find((n) => n.id === activeTab)?.label ?? 'Painel';

  return (
    <div
      className={`min-h-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col ${
        isMobileLayout ? '' : 'lg:flex-row'
      }`}
    >
      {/* Desktop Sidebar */}
      {!isMobileLayout && (
        <aside className="flex w-64 flex-col fixed inset-y-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex h-16 items-center gap-3 px-5 border-b border-slate-200 dark:border-slate-800">
            <BrandMark size="md" />
            <div className="min-w-0">
              <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap block leading-tight">
                3facil.com
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block leading-tight">
                Painel do Lojista
              </span>
            </div>
          </div>

          <div className="px-4 py-4 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="flex items-start gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 shrink-0">
                <Store className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {store?.name || 'Minha Loja'}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                  {storeCfg.label}
                  {store !== null && (
                    <>
                      <span className="mx-1.5 text-slate-300 dark:text-slate-600" aria-hidden="true">
                        ·
                      </span>
                      <span
                        className={
                          store.isPublished
                            ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                            : 'text-amber-700 dark:text-amber-400 font-medium'
                        }
                      >
                        {store.isPublished ? 'Publicada' : 'Rascunho'}
                      </span>
                    </>
                  )}
                </p>
              </div>
            </div>

            {publicStoreUrl && (
              <a
                href={publicStoreUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[34px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-2.5 py-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors"
              >
                <span>Ver vitrine pública</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>

          <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Navegação principal">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`w-full min-h-[44px] flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'brand-badge font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive
                          ? 'brand-text'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    />
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span className="ml-2 inline-flex min-w-[22px] items-center justify-center rounded-md brand-btn px-1.5 py-0.5 text-[11px] font-semibold tabular-nums">
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="border-t border-slate-200 dark:border-slate-800 p-4">
            <div className="mb-3 px-1">
              <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                {user?.name || user?.email}
              </p>
              {user?.name && (
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {user.email}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <PWAInstallButton />
              <button
                type="button"
                onClick={toggleTheme}
                className="w-full min-h-[40px] flex items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4 text-amber-400 shrink-0" />
                ) : (
                  <Moon className="h-4 w-4 text-slate-500 shrink-0" />
                )}
                <span>{theme === 'dark' ? 'Tema Claro' : 'Tema Escuro'}</span>
              </button>
              <button
                type="button"
                onClick={() => logout()}
                className="w-full min-h-[42px] flex items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
              >
                <LogOut className="h-4 w-4 text-slate-400 shrink-0" />
                <span>Sair da conta</span>
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* Mobile Top Bar (<= 52px + safe area) — shows active section to avoid duplicating store title */}
      {isMobileLayout && (
        <header className="sticky top-0 z-30 min-h-[52px] pt-safe flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandMark size="sm" />
            <span className="font-display text-base font-semibold text-slate-900 dark:text-white truncate">
              {activeTab === 'dashboard' ? '3Fácil Lojista' : activeLabel}
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <PWAInstallButton compact />
            {publicStoreUrl && (
              <a
                href={publicStoreUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Abrir vitrine pública"
                title="Abrir site da loja"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg brand-text hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => logout()}
              aria-label="Sair da conta"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>
      )}

      {/* Main Content Area */}
      <main
        ref={mainRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={() => {
          touchStartYRef.current = null;
          if (!isRefreshing) setPullDistance(0);
        }}
        className={`flex-1 ${isMobileLayout ? 'pb-20' : 'pl-64 pb-10'}`}
      >
        {(pullDistance > 0 || isRefreshing) && (
          <div
            className="flex items-center justify-center overflow-hidden transition-all duration-150 text-xs font-medium text-blue-600 dark:text-blue-400"
            style={{ height: `${Math.max(pullDistance, isRefreshing ? 44 : 0)}px` }}
            aria-live="polite"
          >
            {isRefreshing ? (
              <span className="inline-flex items-center gap-1.5">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Atualizando...</span>
              </span>
            ) : pullDistance >= PULL_THRESHOLD ? (
              <span className="inline-flex items-center gap-1.5">
                <ArrowDown className="h-3.5 w-3.5 rotate-180 transition-transform" />
                <span>Solte para atualizar</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 opacity-80">
                <ArrowDown className="h-3.5 w-3.5 transition-transform" />
                <span>Puxe para atualizar</span>
              </span>
            )}
          </div>
        )}
        <div
          className={`mx-auto w-full max-w-7xl ${
            isMobileLayout ? 'px-4 py-4' : 'px-8 py-7'
          }`}
        >
          {children}
        </div>
      </main>

      {/* Mobile Fixed Bottom Navigation (<= 56px + safe area) */}
      {isMobileLayout && (
        <nav
          aria-label="Navegação mobile"
          className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md pb-safe"
        >
          <div className="grid grid-cols-5 h-14">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors ${
                    isActive
                      ? 'brand-text font-semibold'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {isActive && (
                    <span
                      className="absolute top-0 h-0.5 w-8 rounded-full brand-strip"
                      aria-hidden="true"
                    />
                  )}
                  <div className="relative">
                    <Icon className="h-5 w-5" />
                    {item.badge !== undefined && (
                      <span className="absolute -top-1.5 -right-2.5 inline-flex min-w-[16px] h-4 items-center justify-center rounded-full brand-btn px-1 text-[10px] font-semibold tabular-nums">
                        {item.badge > 99 ? '99+' : item.badge}
                      </span>
                    )}
                  </div>
                  <span className={`text-[10px] leading-none tracking-tight whitespace-nowrap ${isActive ? 'font-semibold' : 'font-medium'}`}>
                    {item.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
