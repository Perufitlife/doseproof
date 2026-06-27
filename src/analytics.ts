// Lightweight, privacy-respecting product analytics. No native SDK: posts events to PostHog's
// HTTP capture endpoint. No-ops until a project key is set, so the app runs unchanged in Expo Go.
// distinct_id is a random on-device id (no PII).
import * as SecureStore from 'expo-secure-store';

// DoseProof PostHog project 488601 (us). Public client key — safe to ship in the app bundle.
const POSTHOG_KEY = 'phc_AvDiddM2cTNkbMY8U9Yyqw4B5rNsKyTmuwgds3etnaHn';
const POSTHOG_HOST = 'https://us.i.posthog.com';
const DISTINCT_KEY = 'doseproof_anon_id';

let distinctId: string | null = null;

async function getDistinctId(): Promise<string> {
  if (distinctId) return distinctId;
  let id = await SecureStore.getItemAsync(DISTINCT_KEY);
  if (!id) {
    id = 'a-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
    await SecureStore.setItemAsync(DISTINCT_KEY, id);
  }
  distinctId = id;
  return id;
}

export function track(event: string, properties: Record<string, any> = {}): void {
  if (!POSTHOG_KEY) return;
  (async () => {
    try {
      const id = await getDistinctId();
      await fetch(`${POSTHOG_HOST}/capture/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          api_key: POSTHOG_KEY,
          event,
          distinct_id: id,
          properties: { ...properties, $lib: 'doseproof-rn' },
        }),
      });
    } catch {
      /* swallow — never break the app for analytics */
    }
  })();
}

// Funnel events. `angle` is attached to onboarding so we can measure which of the 3
// positionings (self / loved_one / family) converts to paying — the in-store A/B thesis.
export const Analytics = {
  appOpened: () => track('app_opened'),
  onboardingStarted: () => track('onboarding_started'),
  angleChosen: (angle: string) => track('angle_chosen', { angle }),
  onboardingCompleted: (angle: string) => track('onboarding_completed', { angle }),
  medAdded: (isFirst: boolean) => track('med_added', { is_first: isFirst }),
  doseTaken: (withProof: boolean) => track('dose_taken', { with_proof: withProof }),
  proofCaptured: () => track('proof_captured'),
  proofShared: (taken: number, total: number) => track('proof_shared', { taken, total }),
  doseMissed: () => track('dose_missed'),
  reminderEnabled: () => track('reminder_enabled'),
  pdfExported: () => track('pdf_exported'),
  paywallViewed: (source: string) => track('paywall_viewed', { source }),
  paywallPlanSelected: (plan: string) => track('paywall_plan_selected', { plan }),
  purchaseStarted: (plan: string) => track('purchase_started', { plan }),
  purchaseCompleted: (plan: string) => track('purchase_completed', { plan }),
  purchaseFailed: (plan: string) => track('purchase_failed', { plan }),
  purchaseRestored: () => track('purchase_restored'),
};
