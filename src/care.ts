// Who the app is set up for, and which positioning "angle" the user picked at onboarding.
// We track the angle so we can measure (with ASO + analytics) which audience converts best.
import * as SecureStore from 'expo-secure-store';

export type Angle = 'self' | 'loved_one' | 'family';
const ANGLE_KEY = 'doseproof_angle';
const NAME_KEY = 'doseproof_recipient';

export async function setAngle(a: Angle): Promise<void> {
  await SecureStore.setItemAsync(ANGLE_KEY, a).catch(() => {});
}
export async function getAngle(): Promise<Angle> {
  const v = (await SecureStore.getItemAsync(ANGLE_KEY).catch(() => null)) as Angle | null;
  return v ?? 'loved_one';
}

export async function setRecipientName(name: string): Promise<void> {
  await SecureStore.setItemAsync(NAME_KEY, name).catch(() => {});
}
export async function getRecipientName(): Promise<string> {
  return (await SecureStore.getItemAsync(NAME_KEY).catch(() => null)) ?? '';
}

// Tone helpers so copy adapts to the angle without branching everywhere.
export function recipientLabel(angle: Angle, name: string): string {
  if (angle === 'self') return 'your';
  if (name) return `${name}'s`;
  return angle === 'family' ? "your family's" : "your loved one's";
}
