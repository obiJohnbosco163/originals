export interface NurtureResult {
  reflection: string;
  audioBase64: string | null;
  provider: string;
}

export async function requestNurtureReflection(
  mood: string,
  note: string
): Promise<NurtureResult> {
  const url = process.env.EXPO_PUBLIC_NURTURE_API_URL!;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mood, note }),
  });

  if (!res.ok) {
    throw new Error(`Nurture service error (${res.status})`);
  }

  return await res.json();
}
