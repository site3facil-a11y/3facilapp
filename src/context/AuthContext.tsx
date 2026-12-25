import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  ApiError,
  authApi,
  clearApiCache,
  clearStoredPushToken,
  clearStoredSession,
  dashboardApi,
  getStoredPushToken,
  getStoredToken,
  getStoredUser,
  notificationsApi,
  registerUnauthorizedHandler,
  setStoredSession,
  storesApi,
} from '../services/api';
import type { AuthUser, DashboardResponse, StoreInfo } from '../types/api';

function mergeStoreDetails(prev: StoreInfo | null, incoming?: StoreInfo | null): StoreInfo | null {
  if (!incoming) return prev;
  if (!prev) return incoming;
  const cleaned: Record<string, unknown> = { ...prev };
  for (const [key, val] of Object.entries(incoming)) {
    if (val !== undefined && val !== null && val !== '') {
      cleaned[key] = val;
    } else if (typeof val === 'boolean') {
      cleaned[key] = val;
    }
  }
  return cleaned as unknown as StoreInfo;
}

interface AuthContextValue {
  token: string | null;
  user: AuthUser | null;
  store: StoreInfo | null;
  dashboardData: DashboardResponse | null;
  unreadMessages: number;
  isBootstrapping: boolean;
  sessionNotice: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: (notice?: string) => void;
  setStore: (store: StoreInfo | null) => void;
  mergeStore: (partial: StoreInfo) => void;
  setDashboardData: React.Dispatch<React.SetStateAction<DashboardResponse | null>>;
  setUnreadMessages: React.Dispatch<React.SetStateAction<number>>;
  refreshStoreOverview: (force?: boolean) => Promise<void>;
  clearSessionNotice: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser());
  const [store, setStoreState] = useState<StoreInfo | null>(null);
  const [dashboardData, setDashboardData] = useState<DashboardResponse | null>(null);
  const [unreadMessages, setUnreadMessages] = useState<number>(0);
  const [isBootstrapping, setIsBootstrapping] = useState<boolean>(() => Boolean(getStoredToken()));
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);
  const lastDashboardSyncRef = useRef<number>(0);

  const setStore = useCallback((next: StoreInfo | null) => {
    setStoreState(next);
  }, []);

  const mergeStore = useCallback((partial: StoreInfo) => {
    setStoreState((prev) => mergeStoreDetails(prev, partial));
  }, []);

  const applyDashboard = useCallback((dash: DashboardResponse) => {
    setDashboardData(dash);
    lastDashboardSyncRef.current = Date.now();
    if (dash.store) {
      setStoreState((prev) => mergeStoreDetails(prev, dash.store));
    }
    if (dash.crmStats && typeof dash.crmStats.unreadMessages === 'number') {
      setUnreadMessages(dash.crmStats.unreadMessages);
    }
  }, []);

  const ensureFullStoreProfile = useCallback(async (storeId?: string, currentSlug?: string) => {
    if (!storeId || currentSlug) return;
    try {
      const fullStore = await storesApi.get(storeId);
      setStoreState((prev) => mergeStoreDetails(prev, fullStore));
    } catch {
      // Alguns ambientes restringem GET /api/stores/:id; segue normalmente com os dados de /me e dashboard
    }
  }, []);

  const logout = useCallback((notice?: string) => {
    const pushToken = getStoredPushToken();
    if (pushToken) {
      void notificationsApi.unregisterDeviceToken(pushToken).catch(() => undefined);
      clearStoredPushToken();
    }
    authApi.logout();
    clearStoredSession();
    lastDashboardSyncRef.current = 0;
    setToken(null);
    setUser(null);
    setStoreState(null);
    setDashboardData(null);
    setUnreadMessages(0);
    if (notice) {
      setSessionNotice(notice);
    }
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler((reason) => {
      logout(reason || 'Sua sessão expirou. Faça login novamente.');
    });
  }, [logout]);

  const refreshStoreOverview = useCallback(
    async (force = false) => {
      if (!force && Date.now() - lastDashboardSyncRef.current < 15_000) {
        return;
      }
      try {
        const dash = await dashboardApi.get(force);
        applyDashboard(dash);
      } catch {
        // Erros específicos (ex.: 401) são tratados pelo interceptor
      }
    },
    [applyDashboard]
  );

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      const existingToken = getStoredToken();
      if (!existingToken) {
        if (active) setIsBootstrapping(false);
        return;
      }

      try {
        const me = await authApi.me();
        if (!active) return;
        setUser(me.user);
        setStoredSession(existingToken, me.user);
        if (me.store) {
          setStoreState((prev) => mergeStoreDetails(prev, me.store));
        }
        try {
          const dash = await dashboardApi.get();
          if (active) {
            applyDashboard(dash);
            const resolvedStoreId = dash.store?.id || me.store?.id || me.user.storeId;
            const resolvedSlug = dash.store?.slug || me.store?.slug;
            void ensureFullStoreProfile(resolvedStoreId, resolvedSlug);
          }
        } catch {
          void ensureFullStoreProfile(me.store?.id || me.user.storeId, me.store?.slug);
        }
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiError && err.status === 401) {
          logout('Sua sessão expirou. Faça login novamente.');
        } else {
          setSessionNotice(
            err instanceof Error
              ? err.message
              : 'Não foi possível validar a sessão agora.'
          );
        }
      } finally {
        if (active) setIsBootstrapping(false);
      }
    }

    bootstrap();
    return () => {
      active = false;
    };
  }, [logout, applyDashboard, ensureFullStoreProfile]);

  const login = useCallback(
    async (email: string, password: string) => {
      setSessionNotice(null);
      clearApiCache();
      const res = await authApi.login(email, password);
      setStoredSession(res.token, res.user);
      setToken(res.token);
      setUser(res.user);
      if (res.store) {
        setStoreState(res.store);
      }
      try {
        const dash = await dashboardApi.get(true);
        applyDashboard(dash);
        void ensureFullStoreProfile(
          dash.store?.id || res.store?.id || res.user.storeId,
          dash.store?.slug || res.store?.slug
        );
      } catch {
        void ensureFullStoreProfile(res.store?.id || res.user.storeId, res.store?.slug);
      }
    },
    [applyDashboard, ensureFullStoreProfile]
  );

  const clearSessionNotice = useCallback(() => {
    setSessionNotice(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        store,
        dashboardData,
        unreadMessages,
        isBootstrapping,
        sessionNotice,
        login,
        logout,
        setStore,
        mergeStore,
        setDashboardData,
        setUnreadMessages,
        refreshStoreOverview,
        clearSessionNotice,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser utilizado dentro de AuthProvider');
  }
  return ctx;
}
