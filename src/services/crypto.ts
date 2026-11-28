import * as SecureStore from 'expo-secure-store';
import nacl from 'tweetnacl';
import { encodeBase64, decodeBase64, encodeUTF8, decodeUTF8 } from 'tweetnacl-util';

const KEY_STORAGE = 'originals_device_secret_key_v1';

async function getOrCreateDeviceKey(): Promise<Uint8Array> {
  const existing = await SecureStore.getItemAsync(KEY_STORAGE);
  if (existing) {
    return decodeBase64(existing);
  }
  const freshKey = nacl.randomBytes(nacl.secretbox.keyLength);
  await SecureStore.setItemAsync(KEY_STORAGE, encodeBase64(freshKey));
  return freshKey;
}

export interface EncryptedPayload {
  ciphertext: string;
  nonce: string;
}

export async function encryptEntryPayload(data: {
  note: string;
  reflection: string;
}): Promise<EncryptedPayload> {
  const key = await getOrCreateDeviceKey();
  const nonce = nacl.randomBytes(nacl.secretbox.nonceLength);
  const messageBytes = decodeUTF8(JSON.stringify(data));
  const boxed = nacl.secretbox(messageBytes, nonce, key);

  return {
    ciphertext: encodeBase64(boxed),
    nonce: encodeBase64(nonce),
  };
}

export async function decryptEntryPayload(
  ciphertext: string,
  nonce: string
): Promise<{ note: string; reflection: string } | null> {
  const key = await getOrCreateDeviceKey();
  const opened = nacl.secretbox.open(
    decodeBase64(ciphertext),
    decodeBase64(nonce),
    key
  );
  if (!opened) return null;
  return JSON.parse(encodeUTF8(opened));
}
