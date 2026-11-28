import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import nacl from 'tweetnacl';
import { encodeBase64, decodeBase64, encodeUTF8, decodeUTF8 } from 'tweetnacl-util';

const KEY_STORAGE = 'originals_device_secret_key_v1';
const memoryFallback: Record<string, string> = {};

const isBrowser =
  Platform.OS === 'web' &&
  typeof window !== 'undefined' &&
  typeof window.localStorage !== 'undefined';

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    return isBrowser ? window.localStorage.getItem(key) : memoryFallback[key] || null;
  }
  return await SecureStore.getItemAsync(key);
}

async function setItem(key: string, val: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (isBrowser) {
      window.localStorage.setItem(key, val);
    } else {
      memoryFallback[key] = val;
    }
    return;
  }
  await SecureStore.setItemAsync(key, val);
}

async function getOrCreateDeviceKey(): Promise<Uint8Array> {
  const existing = await getItem(KEY_STORAGE);
  if (existing) return decodeBase64(existing);
  const freshKey = nacl.randomBytes(nacl.secretbox.keyLength);
  await setItem(KEY_STORAGE, encodeBase64(freshKey));
  return freshKey;
}

export async function encryptEntryPayload(data: { note: string; reflection: string }) {
  const key = await getOrCreateDeviceKey();
  const nonce = nacl.randomBytes(nacl.secretbox.nonceLength);
  const boxed = nacl.secretbox(decodeUTF8(JSON.stringify(data)), nonce, key);
  return { ciphertext: encodeBase64(boxed), nonce: encodeBase64(nonce) };
}

export async function decryptEntryPayload(ciphertext: string, nonce: string) {
  const key = await getOrCreateDeviceKey();
  const opened = nacl.secretbox.open(decodeBase64(ciphertext), decodeBase64(nonce), key);
  if (!opened) return null;
  return JSON.parse(encodeUTF8(opened));
}
