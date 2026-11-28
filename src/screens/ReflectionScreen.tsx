import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Audio } from 'expo-av';
import { Colors } from '../theme/colors';

export default function ReflectionScreen({ route, navigation }: any) {
  const { mood, reflection, audioBase64, currentStreak } = route.params || {};
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    return () => {
      if (sound) sound.unloadAsync();
    };
  }, [sound]);

  const toggleAudio = async () => {
    if (!audioBase64) return;
    if (playing && sound) {
      await sound.stopAsync();
      setPlaying(false);
      return;
    }
    const { sound: newSound } = await Audio.Sound.createAsync(
      { uri: `data:audio/mp3;base64,${audioBase64}` },
      { shouldPlay: true }
    );
    setSound(newSound);
    setPlaying(true);
    newSound.setOnPlaybackStatusUpdate((status: any) => {
      if (status.didJustFinish) setPlaying(false);
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.streakPill}>
        <Text style={styles.streakText}>
          {currentStreak || 1}-Day Reflection Streak
        </Text>
      </View>

      <Text style={styles.moodLabel}>MOOD: {(mood || 'Grounded').toUpperCase()}</Text>
      <View style={styles.card}>
        <Text style={styles.reflectionText}>
          {reflection || 'Complete a daily check-in to receive today’s reflection.'}
        </Text>
      </View>

      {audioBase64 ? (
        <TouchableOpacity style={styles.audioBtn} onPress={toggleAudio}>
          <Text style={styles.audioBtnText}>
            {playing ? 'Stop Voice Reflection' : 'Listen to Voice Reflection'}
          </Text>
        </TouchableOpacity>
      ) : null}

      <TouchableOpacity
        style={styles.secondaryBtn}
        onPress={() => navigation.navigate('Badges')}
      >
        <Text style={styles.secondaryBtnText}>View Streak Milestones</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background, padding: 24, paddingTop: 64 },
  streakPill: {
    alignSelf: 'flex-start', backgroundColor: Colors.sageSoft,
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, marginBottom: 20,
  },
  streakText: { color: Colors.sage, fontWeight: '700', fontSize: 13 },
  moodLabel: { fontSize: 12, letterSpacing: 1.4, color: Colors.accent, fontWeight: '700' },
  card: {
    backgroundColor: Colors.card, borderRadius: 20, padding: 24, marginTop: 12,
    borderWidth: 1, borderColor: Colors.border,
  },
  reflectionText: { fontSize: 18, lineHeight: 28, color: Colors.textPrimary },
  audioBtn: {
    backgroundColor: Colors.accent, paddingVertical: 15, borderRadius: 16,
    alignItems: 'center', marginTop: 20,
  },
  audioBtnText: { color: '#FFF', fontWeight: '600', fontSize: 15 },
  secondaryBtn: {
    backgroundColor: Colors.surface, paddingVertical: 15, borderRadius: 16,
    alignItems: 'center', marginTop: 12, borderWidth: 1, borderColor: Colors.border,
  },
  secondaryBtnText: { color: Colors.textPrimary, fontWeight: '600', fontSize: 15 },
});
