// Premium state. Source of truth = RevenueCat "premium" entitlement (real builds).
// Falls back to a locally-persisted flag in Expo Go / dev where the native SDK isn't present.
import React, { createContext, useContext, useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import {
  initPurchases,
  purchasesAvailable,
  entitlementActive,
  restore as rcRestore,
  onEntitlementChange,
} from './purchases';

const KEY = 'doseproof_premium';

interface PremiumCtx {
  premium: boolean;
  setPremium: (v: boolean) => void;
  paywallVisible: boolean;
  paywallSource: string;
  showPaywall: (source?: string) => void;
  hidePaywall: () => void;
  restore: () => Promise<boolean>;
}

const Ctx = createContext<PremiumCtx>({
  premium: false,
  setPremium: () => {},
  paywallVisible: false,
  paywallSource: '',
  showPaywall: () => {},
  hidePaywall: () => {},
  restore: async () => false,
});

export function PremiumProvider({ children }: { children: React.ReactNode }) {
  const [premium, setPremiumState] = useState(false);
  const [paywallVisible, setPaywallVisible] = useState(false);
  const [paywallSource, setPaywallSource] = useState('');

  useEffect(() => {
    let mounted = true;
    (async () => {
      await initPurchases();
      if (purchasesAvailable()) {
        const active = await entitlementActive();
        if (mounted) setPremiumState(active);
        onEntitlementChange((a) => mounted && setPremiumState(a));
      } else {
        const v = await SecureStore.getItemAsync(KEY);
        if (mounted) setPremiumState(v === '1');
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const setPremium = (v: boolean) => {
    setPremiumState(v);
    SecureStore.setItemAsync(KEY, v ? '1' : '0').catch(() => {});
  };

  const restore = async (): Promise<boolean> => {
    if (purchasesAvailable()) {
      const ok = await rcRestore();
      setPremiumState(ok);
      return ok;
    }
    const v = await SecureStore.getItemAsync(KEY);
    const has = v === '1';
    setPremiumState(has);
    return has;
  };

  return (
    <Ctx.Provider
      value={{
        premium,
        setPremium,
        paywallVisible,
        paywallSource,
        showPaywall: (source = '') => {
          setPaywallSource(source);
          setPaywallVisible(true);
        },
        hidePaywall: () => setPaywallVisible(false),
        restore,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export const usePremium = () => useContext(Ctx);
