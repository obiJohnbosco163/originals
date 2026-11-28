import React, { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, ScrollView } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Colors } from '../theme/colors';
import { supabase, ensureAuthSession } from '../services/supabase';
import { mintStreakBadge } from '../solana/badgeProgram';

const MILESTONES =;

export default function BadgesScreen() {
  const [streak, setStreak] = useState(0);
  const [minted, setMinted] = useState<Record<number, string>>({});
  const [mintingDays, setMintingDays] = useState<number | null>(null);

  const loadData = async () => {
    const userId = await ensureAuthSession();
    const { data: streakRow } = await supabase
      .from('streaks')
      .select('current_streak, longest_streak')
      .eq('user_id', userId)
      .maybeSingle();

    setStreak(Math.max(streakRow?.current_streak || 0, streakRow?.longest_streak || 0));

    const { data: badgeRows } = await supabase
      .from('badges')
      .select('streak_days, tx_signature')
      .eq('user_id', userId);

    const map: Record<number, string> = {};
    (badgeRows || []).forEach((b: any) => (map[b.streak_days] = b.tx_signature));
    setMinted(map);
  };

  useFocusEffect(
    useCallback(() => {
      loadData().catch(() => {});
    }, [])
  );

  const handleMint = async (days: number) => {
    setMintingDays(days);
    try {
      const userId = await ensureAuthSession();
      const res = await mintStreakBadge(days);
      await supabase.from('badges').insert({
        user_id: userId,
        streak_days: days,
        wallet_address: res.walletAddress,
        badge_pda: res.badgePda,
        tx_signature: res.signature,
      });
      await loadData();
      Alert.alert('Badge Minted on Solana!', `Tx: ${res.signature.slice(0, 16)}...`);
    } catch (err: any) {
      Alert.alert('Mint failed', err.message || 'Could not connect wallet.');
    } finally {
      setMintingDays(null);
    }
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
                  ? `Minted on Devnet (${minted[days].slice(0, 10)}...)`
                  : unlocked
                  ? 'Unlocked — ready to mint via Solana Mobile Wallet'
                  : `Reach a ${days}-day streak to unlock`}
              </Text>
            </View>

            <TouchableOpacity
              style={[
                styles.mintBtn,
                (!unlocked || isMinted) && styles.mintBtnDisabled,
              ]}
              disabled={!unlocked || isMinted || mintingDays === days}
              onPress={() => handleMint(days)}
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
