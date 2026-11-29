import { Platform } from 'react-native';

export interface NurtureResult {
  reflection: string;
  audioBase64: string | null;
  provider: string;
}

function getNurtureApiUrl(): string {
  const configuredUrl = process.env.EXPO_PUBLIC_NURTURE_API_URL?.trim();
  if (configuredUrl) return configuredUrl;
  if (Platform.OS === 'web') return '/.netlify/functions/nurture';
  throw new Error(
    'Set EXPO_PUBLIC_NURTURE_API_URL to the deployed Netlify nurture function URL.'
  );
}

export async function requestNurtureReflection(
  mood: string,
  note: string
): Promise<NurtureResult> {
  const res = await fetch(getNurtureApiUrl(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mood, note }),
  });

  const data: unknown = await res.json();
  if (!res.ok) {
    const message =
      typeof data === 'object' &&
      data !== null &&
      'error' in data &&
      typeof data.error === 'string'
        ? data.error
        : `Nurture service error (${res.status})`;
    throw new Error(message);
  }

  if (
    typeof data !== 'object' ||
    data === null ||
    !('reflection' in data) ||
    typeof data.reflection !== 'string' ||
    !('audioBase64' in data) ||
    (data.audioBase64 !== null && typeof data.audioBase64 !== 'string') ||
    !('provider' in data) ||
    typeof data.provider !== 'string'
  ) {
    throw new Error('Nurture service returned an invalid response.');
  }

  return {
    reflection: data.reflection,
    audioBase64: data.audioBase64,
    provider: data.provider,
  };
}
