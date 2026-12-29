import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Loader2, Monitor, Smartphone } from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { AppShell, type AppTab } from './components/layout/AppShell';
import { AppUpdateNotice } from './components/ui/AppUpdateNotice';
import { BrandMark } from './components/ui/BrandMark';
import { OfflineIndicator } from './components/ui/PWAInstallButton';
import { PushNotificationsManager } from './components/ui/PushNotificationsManager';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ViewportProvider, useViewport } from './context/ViewportContext';
import { LoginPage } from './pages/LoginPage';
import type { LeadStatus } from './types/api';
import { runTopBackHandler } from './utils/androidBackStack';

const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const MensagensPage = lazy(() =>
  import('./pages/MensagensPage').then((m) => ({ default: m.MensagensPage }))
);
const CrmPage = lazy(() => import('./pages/CrmPage').then((m) => ({ default: m.CrmPage })));
const AnunciosPage = lazy(() =>
  import('./pages/AnunciosPage').then((m) => ({ default: m.AnunciosPage }))
);
const LojaPage = lazy(() => import('./pages/LojaPage').then((m) => ({ default: m.LojaPage })));

function PageLoader() {
  return (
    <div className="py-16 flex flex-col items-center justify-center gap-2 text-slate-500 dark:text-slate-400">
      <Loader2 className="h-5 w-5 animate-spin brand-text" />
      <span className="text-xs">Carregando...</span>
    </div>
  );
}

function MerchantAppContent() {
  const { token, user, isBootstrapping } = useAuth();
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [pendingCrmLeadId, setPendingCrmLeadId] = useState<string | null>(null);
  const [pendingCrmStatus, setPendingCrmStatus] = useState<LeadStatus | '' | null>(null);
  const [pendingMessagesLeadId, setPendingMessagesLeadId] = useState<string | null>(null);
  const activeTabRef = useRef<AppTab>(activeTab);
  activeTabRef.current = activeTab;

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let listenerHandle: { remove: () => Promise<void> } | null = null;
    let active = true;

    CapacitorApp.addListener('backButton', () => {
      if (runTopBackHandler()) return;
      if (activeTabRef.current !== 'dashboard') {
        setActiveTab('dashboard');
        return;
      }
      CapacitorApp.minimizeApp().catch(() => {
        CapacitorApp.exitApp();
      });
    }).then((handle) => {
      if (active) listenerHandle = handle;
      else handle.remove();
    });

    return () => {
      active = false;
      listenerHandle?.remove();
    };
  }, []);

  function openLeadInCrm(leadId: string) {
    setPendingCrmStatus(null);
    setPendingCrmLeadId(leadId);
    setActiveTab('crm');
  }

  function openCrmAtStage(stage: LeadStatus | '') {
    setPendingCrmLeadId(null);
    setPendingCrmStatus(stage);
    setActiveTab('crm');
  }

  function openLeadInMessages(leadId: string) {
    setPendingMessagesLeadId(leadId);
    setActiveTab('mensagens');
  }

  function openProposals(leadId?: string | null) {
    setPendingCrmStatus(null);
    if (leadId) {
      setPendingCrmLeadId(leadId);
    }
    setActiveTab('crm');
  }

  return (
    <>
      {isBootstrapping ? (
        <div className="min-h-full bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center gap-3 px-4 py-16">
          <BrandMark size="lg" />
          <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
            <Loader2 className="h-4 w-4 animate-spin brand-text" />
            <span>Validando sessão da loja...</span>
          </div>
        </div>
      ) : !token || !user ? (
        <LoginPage />
      ) : (
        <AppShell activeTab={activeTab} onSelectTab={setActiveTab}>
          <Suspense fallback={<PageLoader />}>
            {activeTab === 'dashboard' && (
              <DashboardPage
                onNavigateTab={setActiveTab}
                onOpenCrmStage={openCrmAtStage}
                onOpenLeadInCrm={openLeadInCrm}
                onOpenLeadInMessages={openLeadInMessages}
              />
            )}

            {activeTab === 'mensagens' && (
              <MensagensPage
                initialLeadId={pendingMessagesLeadId}
                onConsumeInitialLead={() => setPendingMessagesLeadId(null)}
                onOpenLeadInCrm={openLeadInCrm}
              />
            )}

            {activeTab === 'crm' && (
              <CrmPage
                initialLeadId={pendingCrmLeadId}
                onConsumeInitialLead={() => setPendingCrmLeadId(null)}
                initialStatus={pendingCrmStatus}
                onConsumeInitialStatus={() => setPendingCrmStatus(null)}
                onOpenLeadInMessages={openLeadInMessages}
              />
            )}

            {activeTab === 'anuncios' && <AnunciosPage />}

            {activeTab === 'loja' && <LojaPage />}
          </Suspense>
        </AppShell>
      )}
      <PushNotificationsManager onOpenProposals={openProposals} />
    </>
  );
}

function AppViewportFrame() {
  const { mode, setMode } = useViewport();
  const isMobileFrame = mode === 'mobile';

  return (
    <div
      className={
        isMobileFrame
          ? 'min-h-dvh bg-slate-100 dark:bg-slate-950 md:py-5 md:px-4 flex flex-col items-center justify-start'
          : 'min-h-dvh bg-slate-50 dark:bg-slate-950'
      }
    >
      {/* Barra discreta visível apenas em telas grandes (desktop) */}
      <div className="hidden lg:flex items-center justify-between w-full max-w-[412px] mb-3 px-1">
        {isMobileFrame && (
          <>
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Visualização Celular (412 × 844)
            </span>
            <button
              type="button"
              onClick={() => setMode('desktop')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <Monitor className="h-3.5 w-3.5" />
              <span>Expandir tela</span>
            </button>
          </>
        )}
      </div>

      {!isMobileFrame && (
        <button
          type="button"
          onClick={() => setMode('mobile')}
          className="hidden lg:inline-flex fixed top-3 right-4 z-50 items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 shadow-xs hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          <Smartphone className="h-3.5 w-3.5 brand-text" />
          <span>Modo celular</span>
        </button>
      )}

      <div
        className={
          isMobileFrame
            ? 'w-full min-h-dvh md:min-h-0 md:w-[412px] md:h-[min(844px,calc(100dvh-4.5rem))] md:rounded-[28px] md:border md:border-slate-300 dark:md:border-slate-800 md:shadow-xl bg-slate-50 dark:bg-slate-950 md:overflow-y-auto overflow-x-hidden relative md:[transform:translateZ(0)]'
            : 'w-full min-h-dvh'
        }
      >
        <MerchantAppContent />
        <OfflineIndicator />
        <AppUpdateNotice />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ViewportProvider>
      <AuthProvider>
        <AppViewportFrame />
      </AuthProvider>
    </ViewportProvider>
  );
}
