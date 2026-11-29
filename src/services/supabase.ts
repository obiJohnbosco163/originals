import 'react-native-get-random-values';
import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { encryptEntryPayload, decryptEntryPayload } from './crypto';
import { Platform } from 'react-native';

function getRequiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing required app configuration: ${name}`);
  return value;
}

const supabaseUrl = getRequiredEnv('EXPO_PUBLIC_SUPABASE_URL');
const supabaseAnonKey = getRequiredEnv('EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY');

const isBrowser =
  Platform.OS === 'web' &&
  typeof window !== 'undefined' &&
  typeof window.localStorage !== 'undefined';

const ExpoSecureStoreAdapter = {
  getItem: (key: string) => {
    if (Platform.OS === 'web') {
      return Promise.resolve(isBrowser ? window.localStorage.getItem(key) : null);
    }
    return SecureStore.getItemAsync(key);
  },
  setItem: (key: string, value: string) => {
    if (Platform.OS === 'web') {
      if (isBrowser) window.localStorage.setItem(key, value);
      return Promise.resolve();
    }
    return SecureStore.setItemAsync(key, value);
  },
  removeItem: (key: string) => {
    if (Platform.OS === 'web') {
      if (isBrowser) window.localStorage.removeItem(key);
      return Promise.resolve();
    }
    return SecureStore.deleteItemAsync(key);
  },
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
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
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

  const { data: streakData, error: streakError } = await supabase
    .from('streaks')
    .select('current_streak, longest_streak, last_checkin_date')
    .eq('user_id', userId)
    .maybeSingle();
  if (streakError) throw streakError;

  let currentStreak = 1;
  let longestStreak = streakData?.longest_streak || 1;

  if (streakData) {
    if (streakData.last_checkin_date === today) {
      currentStreak = streakData.current_streak;
    } else if (streakData.last_checkin_date === yesterday) {
      currentStreak = streakData.current_streak + 1;
    }
    longestStreak = Math.max(longestStreak, currentStreak);
  }

  const { error: streakUpdateError } = await supabase.from('streaks').upsert({
    user_id: userId,
    current_streak: currentStreak,
    longest_streak: longestStreak,
    last_checkin_date: today,
  });
  if (streakUpdateError) throw streakUpdateError;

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
