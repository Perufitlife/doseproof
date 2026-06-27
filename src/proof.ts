// Proof-of-dose: the wedge. When a dose is marked taken, the user can snap a quick photo
// (the empty pill compartment / pills in hand). The photo IS the proof a caregiver trusts —
// not just a tap. Photos are persisted on-device only.
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Crypto from 'expo-crypto';

const PROOF_DIR = FileSystem.documentDirectory + 'proofs/';

async function ensureDir(): Promise<void> {
  try {
    const info = await FileSystem.getInfoAsync(PROOF_DIR);
    if (!info.exists) await FileSystem.makeDirectoryAsync(PROOF_DIR, { intermediates: true });
  } catch {
    /* ignore */
  }
}

export async function requestCameraPermission(): Promise<boolean> {
  const cur = await ImagePicker.getCameraPermissionsAsync();
  if (cur.granted) return true;
  const req = await ImagePicker.requestCameraPermissionsAsync();
  return req.granted;
}

/**
 * Launch the camera and persist the photo. Returns a stable file:// uri, or null if the
 * user cancelled or permission was denied.
 */
export async function captureProof(): Promise<string | null> {
  const ok = await requestCameraPermission();
  if (!ok) return null;
  const result = await ImagePicker.launchCameraAsync({
    quality: 0.5,
    allowsEditing: false,
    exif: false,
  });
  if (result.canceled || !result.assets?.length) return null;
  const srcUri = result.assets[0].uri;
  await ensureDir();
  const dest = PROOF_DIR + Crypto.randomUUID() + '.jpg';
  try {
    await FileSystem.copyAsync({ from: srcUri, to: dest });
    return dest;
  } catch {
    // Fall back to the original uri if the copy fails — still usable this session.
    return srcUri;
  }
}

export async function deleteProof(uri: string | null): Promise<void> {
  if (!uri || !uri.startsWith(PROOF_DIR)) return;
  try {
    await FileSystem.deleteAsync(uri, { idempotent: true });
  } catch {
    /* ignore */
  }
}
