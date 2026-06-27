// Per-dose daily reminders = the retention + adherence engine. Local notifications only (v0).
import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { Med } from './types';

const ENABLED_KEY = 'doseproof_reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function requestPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const req = await Notifications.requestPermissionsAsync();
  return req.granted;
}

export async function isRemindersEnabled(): Promise<boolean> {
  return (await SecureStore.getItemAsync(ENABLED_KEY).catch(() => null)) === '1';
}

/** Cancel everything and re-schedule one daily reminder per distinct med time. */
export async function rescheduleReminders(meds: Med[]): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!(await isRemindersEnabled())) return;
  // Group med names by "HH:MM".
  const byTime = new Map<string, string[]>();
  for (const m of meds) {
    if (!m.active) continue;
    for (const t of m.times) {
      const arr = byTime.get(t) ?? [];
      arr.push(m.name);
      byTime.set(t, arr);
    }
  }
  for (const [t, names] of byTime) {
    const [hour, minute] = t.split(':').map(Number);
    const list = names.slice(0, 4).join(', ') + (names.length > 4 ? '…' : '');
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '💊 Medication time',
        body: `Time for: ${list}. Tap "Taken" and snap a photo to confirm.`,
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute },
    });
  }
}

export async function setRemindersEnabled(on: boolean, meds: Med[]): Promise<boolean> {
  if (on) {
    const ok = await requestPermission();
    if (!ok) return false;
  }
  await SecureStore.setItemAsync(ENABLED_KEY, on ? '1' : '0');
  await rescheduleReminders(meds);
  return true;
}

export function formatTime(hour: number, minute: number): string {
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:${String(minute).padStart(2, '0')} ${ampm}`;
}

export function formatHHMM(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  return formatTime(h, m);
}

// DEV ONLY.
export async function sendTestNotification(): Promise<boolean> {
  const ok = await requestPermission();
  if (!ok) return false;
  await Notifications.scheduleNotificationAsync({
    content: { title: 'DoseProof test 💊', body: 'Notifications are working.' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, repeats: false },
  });
  return true;
}
