import 'react-native-get-random-values';
import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { encryptEntryPayload, decryptEntryPayload } from './crypto';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

const ExpoSecureStoreAdapter = {
  getItem: (key: string) => SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  removeItem: (key: string) => SecureStore.deleteItemAsync(key),
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: ExpoSecureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

export async function ensureAuthSession(): Promise<string> {
  const { data: sessionData } = await supabase.auth.getSession();
  if (sessionData.session?.user) {
    return sessionData.session.user.id;
  }
  const { data, error } = await supabase.auth.signInAnonymously();
  if (error || !data.user) throw error || new Error('Auth failed');
  return data.user.id;
}

export async function saveDailyCheckIn(params: {
  moodTag: string;
  note: string;
  reflection: string;
}): Promise<{ currentStreak: number; longestStreak: number }> {
  const userId = await ensureAuthSession();
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  const encrypted = await encryptEntryPayload({
    note: params.note,
    reflection: params.reflection,
  });

  const { error: entryErr } = await supabase.from('entries').upsert(
    {
      user_id: userId,
      entry_date: today,
      mood_tag: params.moodTag,
      ciphertext: encrypted.ciphertext,
      nonce: encrypted.nonce,
    },
    { onConflict: 'user_id,entry_date' }
  );
  if (entryErr) throw entryErr;

  const { data: streakRow } = await supabase
    .from('streaks')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  let currentStreak = 1;
  let longestStreak = streakRow?.longest_streak || 1;

  if (streakRow) {
    if (streakRow.last_checkin_date === today) {
      currentStreak = streakRow.current_streak;
    } else if (streakRow.last_checkin_date === yesterday) {
      currentStreak = streakRow.current_streak + 1;
    }
    longestStreak = Math.max(longestStreak, currentStreak);
  }

  await supabase.from('streaks').upsert({
    user_id: userId,
    current_streak: currentStreak,
    longest_streak: longestStreak,
    last_checkin_date: today,
  });

  return { currentStreak, longestStreak };
}

export async function fetchDecryptedHistory() {
  const userId = await ensureAuthSession();
  const { data, error } = await supabase
    .from('entries')
    .select('*')
    .eq('user_id', userId)
    .order('entry_date', { ascending: false });

  if (error) throw error;

  const results = [];
  for (const row of data || []) {
    const decrypted = await decryptEntryPayload(row.ciphertext, row.nonce);
    if (decrypted) {
      results.push({
        id: row.id,
        date: row.entry_date,
        moodTag: row.mood_tag,
        note: decrypted.note,
        reflection: decrypted.reflection,
      });
    }
  }
  return results;
}
