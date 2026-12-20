import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, logOutUser, signInWithGoogle, testConnection } from '../lib/firebase';
import { EMPTY_HEALTH_DATA, loadAllUserHealthData } from '../lib/healthDb';
import type { HealthDataState, NavRoute, ToastMessage } from '../types/healthcare';

interface AppContextValue {
  route: NavRoute;
  setRoute: (route: NavRoute) => void;
  user: User | null;
  authReady: boolean;
  data: HealthDataState;
  dataLoading: boolean;
  dataError: string | null;
  refreshData: () => Promise<void>;
  textScale: 'standard' | 'large';
  setLocalTextScale: (scale: 'standard' | 'large') => void;
  lowBandwidthMode: boolean;
  setLocalLowBandwidth: (enabled: boolean) => void;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  toasts: ToastMessage[];
  pushToast: (type: ToastMessage['type'], text: string) => void;
  dismissToast: (id: string) => void;
  requireAuth: (actionLabel: string) => boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<NavRoute>('dashboard');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [data, setData] = useState<HealthDataState>(EMPTY_HEALTH_DATA);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [localTextScale, setLocalTextScale] = useState<'standard' | 'large'>('standard');
  const [localLowBandwidth, setLocalLowBandwidth] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((type: ToastMessage['type'], text: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshData = useCallback(async () => {
    const uid = auth.currentUser?.uid;
    if (!uid) {
      setData(EMPTY_HEALTH_DATA);
      return;
    }
    setDataLoading(true);
    setDataError(null);
    try {
      const loaded = await loadAllUserHealthData(uid);
      setData(loaded);
      if (loaded.profile?.textScale) {
        setLocalTextScale(loaded.profile.textScale);
      }
      if (typeof loaded.profile?.lowBandwidthMode === 'boolean') {
        setLocalLowBandwidth(loaded.profile.lowBandwidthMode);
      }
    } catch (err) {
      console.error('Failed to load user records:', err);
      setDataError('Could not load your saved health records right now. Please try refreshing.');
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (currentUser) {
        void refreshData();
      } else {
        setData(EMPTY_HEALTH_DATA);
        setDataError(null);
      }
    });
    return unsub;
  }, [refreshData]);

  const effectiveScale = localTextScale;
  useEffect(() => {
    const root = document.documentElement;
    if (effectiveScale === 'large' || route === 'elderly') {
      root.classList.add('text-scale-large');
    } else {
      root.classList.remove('text-scale-large');
    }
  }, [effectiveScale, route]);

  const signIn = useCallback(async () => {
    try {
      await signInWithGoogle();
      pushToast('success', 'Signed in. Your health records are now synced securely.');
    } catch (err) {
      console.error('Sign-in error:', err);
      pushToast('error', 'Sign-in could not be completed. Please allow popups and try again.');
    }
  }, [pushToast]);

  const signOut = useCallback(async () => {
    try {
      await logOutUser();
      setData(EMPTY_HEALTH_DATA);
      pushToast('info', 'Signed out safely.');
    } catch (err) {
      console.error('Sign-out error:', err);
      pushToast('error', 'Could not sign out right now.');
    }
  }, [pushToast]);

  const requireAuth = useCallback(
    (actionLabel: string) => {
      if (user) return true;
      pushToast('info', `Please sign in with Google to ${actionLabel}.`);
      return false;
    },
    [user, pushToast],
  );

  return (
    <AppContext.Provider
      value={{
        route,
        setRoute,
        user,
        authReady,
        data,
        dataLoading,
        dataError,
        refreshData,
        textScale: localTextScale,
        setLocalTextScale,
        lowBandwidthMode: localLowBandwidth,
        setLocalLowBandwidth,
        signIn,
        signOut,
        toasts,
        pushToast,
        dismissToast,
        requireAuth,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
