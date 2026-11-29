import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, ScrollView, Alert,
} from 'react-native';
import { Colors } from '../theme/colors';
import { requestNurtureReflection } from '../services/nurture';
import { saveDailyCheckIn } from '../services/supabase';

const MOODS = ['Grounded', 'Hopeful', 'Heavy', 'Restless', 'Grateful', 'Tired'];

export default function CheckInScreen({ navigation }: any) {
  const [selectedMood, setSelectedMood] = useState('Grounded');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const nurture = await requestNurtureReflection(selectedMood, note.trim());
      const streakStats = await saveDailyCheckIn({
        moodTag: selectedMood,
        note: note.trim(),
        reflection: nurture.reflection,
      });

      setNote('');
      navigation.navigate('Reflection', {
        mood: selectedMood,
        reflection: nurture.reflection,
        audioBase64: nurture.audioBase64,
        currentStreak: streakStats.currentStreak,
      });
    } catch (error) {
      Alert.alert(
        'Check-in issue',
        error instanceof Error ? error.message : 'Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.kicker}>DAILY CHECK-IN</Text>
      <Text style={styles.title}>How are you arriving today?</Text>
      <Text style={styles.subtitle}>
        Encrypted on your device before sync. Only you hold the key.
      </Text>

      <View style={styles.moodGrid}>
        {MOODS.map((mood) => {
          const active = mood === selectedMood;
          return (
            <TouchableOpacity
              key={mood}
              style={[styles.moodChip, active && styles.moodChipActive]}
              onPress={() => setSelectedMood(mood)}
            >
              <Text style={[styles.moodText, active && styles.moodTextActive]}>
                {mood}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={styles.label}>A brief note (optional)</Text>
      <TextInput
        style={styles.input}
        placeholder="What is sitting on your mind right now?"
        placeholderTextColor={Colors.textSecondary}
        multiline
        numberOfLines={4}
        maxLength={2000}
        value={note}
        onChangeText={setNote}
      />

      <TouchableOpacity
        style={[styles.button, loading && styles.buttonDisabled]}
        onPress={handleSubmit}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#FFF" />
        ) : (
          <Text style={styles.buttonText}>Receive Reflection</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 24, paddingTop: 56 },
  kicker: { fontSize: 12, letterSpacing: 1.5, color: Colors.accent, fontWeight: '700' },
  title: { fontSize: 28, fontWeight: '700', color: Colors.textPrimary, marginTop: 8 },
  subtitle: { fontSize: 14, color: Colors.textSecondary, marginTop: 6, marginBottom: 24 },
  moodGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
  moodChip: {
    paddingVertical: 10, paddingHorizontal: 16, borderRadius: 20,
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
  },
  moodChipActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  moodText: { color: Colors.textPrimary, fontWeight: '500' },
  moodTextActive: { color: '#FFF', fontWeight: '600' },
  label: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary, marginBottom: 8 },
  input: {
    backgroundColor: Colors.card, borderRadius: 16, padding: 16, minHeight: 120,
    textAlignVertical: 'top', color: Colors.textPrimary, borderWidth: 1,
    borderColor: Colors.border, fontSize: 15, marginBottom: 24,
  },
  button: {
    backgroundColor: Colors.textPrimary, paddingVertical: 16, borderRadius: 16,
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
});
