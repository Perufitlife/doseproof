// Optional Face ID / passcode gate so medication records stay private even on an unlocked phone.
// Setting persisted on-device (SecureStore).
import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';

const KEY = 'doseproof_lock';

export async function isLockEnabled(): Promise<boolean> {
  try {
    return (await SecureStore.getItemAsync(KEY)) === '1';
  } catch {
    return false;
  }
}

export async function setLockEnabled(on: boolean): Promise<void> {
  try {
    await SecureStore.setItemAsync(KEY, on ? '1' : '0');
  } catch {
    /* ignore */
  }
}

export async function lockAvailable(): Promise<boolean> {
  try {
    const hw = await LocalAuthentication.hasHardwareAsync();
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    return hw && enrolled;
  } catch {
    return false;
  }
}

export async function authenticate(): Promise<boolean> {
  try {
    const res = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Unlock DoseProof',
      fallbackLabel: 'Use passcode',
    });
    return res.success;
  } catch {
    return false;
  }
}
