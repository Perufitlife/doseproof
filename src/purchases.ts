// RevenueCat (StoreKit) integration — wrapped so it degrades gracefully in Expo Go,
// where the native module isn't present. Real billing works in dev/TestFlight/App Store builds.
import { Platform } from 'react-native';

// DoseProof RevenueCat project (proj22296cee). Public iOS SDK key — safe to ship in the app.
// Empty key => treated as unavailable, so Expo Go / dev falls back to the local premium flag.
export const IOS_API_KEY = 'appl_PirxNpRXgNukdphZhTqgFHKbsQj';
export const ENTITLEMENT = 'premium';

let Purchases: any = null;
let available = false;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  Purchases = require('react-native-purchases').default;
  available = !!Purchases;
} catch {
  available = false;
}

let configured = false;

export function purchasesAvailable(): boolean {
  return available && configured;
}

export async function initPurchases(): Promise<void> {
  if (!available || configured || !IOS_API_KEY) return;
  try {
    if (Platform.OS === 'ios') {
      Purchases.configure({ apiKey: IOS_API_KEY });
      configured = true;
    }
  } catch {
    configured = false;
  }
}

export async function entitlementActive(): Promise<boolean> {
  if (!purchasesAvailable()) return false;
  try {
    const info = await Purchases.getCustomerInfo();
    return !!info?.entitlements?.active?.[ENTITLEMENT];
  } catch {
    return false;
  }
}

export async function getPackages(): Promise<any[] | null> {
  if (!purchasesAvailable()) return null;
  try {
    const offerings = await Purchases.getOfferings();
    const pkgs = offerings?.current?.availablePackages;
    return pkgs && pkgs.length ? pkgs : null;
  } catch {
    return null;
  }
}

export async function purchasePackage(pkg: any): Promise<boolean> {
  if (!purchasesAvailable()) return false;
  const { customerInfo } = await Purchases.purchasePackage(pkg);
  return !!customerInfo?.entitlements?.active?.[ENTITLEMENT];
}

export async function restore(): Promise<boolean> {
  if (!purchasesAvailable()) return false;
  try {
    const info = await Purchases.restorePurchases();
    return !!info?.entitlements?.active?.[ENTITLEMENT];
  } catch {
    return false;
  }
}

export function onEntitlementChange(cb: (active: boolean) => void): void {
  if (!purchasesAvailable()) return;
  try {
    Purchases.addCustomerInfoUpdateListener((info: any) => {
      cb(!!info?.entitlements?.active?.[ENTITLEMENT]);
    });
  } catch {
    /* no-op */
  }
}
