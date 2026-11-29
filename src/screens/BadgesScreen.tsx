import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Colors } from '../theme/colors';
import { supabase, ensureAuthSession } from '../services/supabase';
import { mintStreakBadge, SOLANA_CLUSTER } from '../solana/badgeProgram';

const MILESTONES = [3, 7, 14, 30];

export default function BadgesScreen() {
  const [streak, setStreak] = useState(0);
  const [minted, setMinted] = useState<Record<number, string>>({});
  const [mintingDays, setMintingDays] = useState<number | null>(null);

  const loadData = async () => {
    const userId = await ensureAuthSession();
    const { data: streakRow, error: streakError } = await supabase
      .from('streaks')
      .select('current_streak, longest_streak')
      .eq('user_id', userId)
      .maybeSingle();
    if (streakError) throw streakError;

    setStreak(Math.max(streakRow?.current_streak || 0, streakRow?.longest_streak || 0));

    const { data: badgeRows, error: badgeError } = await supabase
      .from('badges')
      .select('streak_days, tx_signature')
      .eq('user_id', userId);
    if (badgeError) throw badgeError;

    const map: Record<number, string> = {};
    (badgeRows || []).forEach((badge) => {
      map[badge.streak_days] = badge.tx_signature;
    });
    setMinted(map);
  };

  useFocusEffect(
    useCallback(() => {
      loadData().catch((error: unknown) => {
        Alert.alert(
          'Badges unavailable',
          error instanceof Error ? error.message : 'Could not load your badges.'
        );
      });
    }, [])
  );

  const handleMint = async (days: number) => {
    setMintingDays(days);
    try {
      const userId = await ensureAuthSession();
      const res = await mintStreakBadge(days);
      const { error } = await supabase.from('badges').upsert({
        user_id: userId,
        streak_days: days,
        wallet_address: res.walletAddress,
        badge_pda: res.badgePda,
        tx_signature: res.signature,
      }, { onConflict: 'user_id,streak_days' });
      if (error) {
        throw new Error(
          `Badge was minted on-chain, but could not be saved to your account: ${error.message}`
        );
      }
      await loadData();
      Alert.alert('Badge Minted on Solana!', `Tx: ${res.signature.slice(0, 16)}...`);
    } catch (error) {
      Alert.alert(
        'Mint failed',
        error instanceof Error ? error.message : 'Could not connect wallet.'
      );
    } finally {
      setMintingDays(null);
    }
  };

  const confirmMint = (days: number) => {
    const summary =
      `Mint the ${days}-day badge to the connected wallet on Solana ${SOLANA_CLUSTER}? ` +
      'Your wallet will show the network fee and badge account rent before signing.';

    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(summary)) {
        void handleMint(days);
      }
      return;
    }

    Alert.alert('Review badge mint', summary, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Continue', onPress: () => void handleMint(days) },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      <Text style={styles.title}>Soulbound Milestones</Text>
      <Text style={styles.subtitle}>
        Current best streak: {streak} {streak === 1 ? 'day' : 'days'}
      </Text>

      {MILESTONES.map((days) => {
        const isMinted = Boolean(minted[days]);
        const unlocked = streak >= days;
        return (
          <View key={days} style={styles.card}>
            <View>
              <Text style={styles.badgeTitle}>{days}-Day Consistency Badge</Text>
              <Text style={styles.badgeSub}>
                {isMinted
                  ? `Minted on ${SOLANA_CLUSTER} (${minted[days].slice(0, 10)}...)`
                  : unlocked
                  ? 'Unlocked — ready to mint via Solana Wallet'
                  : `Reach a ${days}-day streak to unlock`}
              </Text>
            </View>

            <TouchableOpacity
              style={[
                styles.mintBtn,
                (!unlocked || isMinted || mintingDays !== null) && styles.mintBtnDisabled,
              ]}
              disabled={!unlocked || isMinted || mintingDays !== null}
              onPress={() => confirmMint(days)}
            >
              <Text style={styles.mintBtnText}>
                {isMinted ? 'Minted' : mintingDays === days ? 'Signing...' : 'Mint'}
              </Text>
            </TouchableOpacity>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background, padding: 24, paddingTop: 56 },
  title: { fontSize: 26, fontWeight: '700', color: Colors.textPrimary },
  subtitle: { fontSize: 14, color: Colors.sage, fontWeight: '600', marginBottom: 24 },
  card: {
    backgroundColor: Colors.card, borderRadius: 18, padding: 18, marginBottom: 14,
    borderWidth: 1, borderColor: Colors.border, flexDirection: 'row',
    justifyContent: 'space-between', alignItems: 'center',
  },
  badgeTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  badgeSub: { fontSize: 12, color: Colors.textSecondary, marginTop: 4, maxWidth: 210 },
  mintBtn: {
    backgroundColor: Colors.accent, paddingVertical: 10, paddingHorizontal: 18,
    borderRadius: 12,
  },
  mintBtnDisabled: { backgroundColor: Colors.surface },
  mintBtnText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
});
