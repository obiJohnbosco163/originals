import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Colors } from '../theme/colors';
import { fetchDecryptedHistory } from '../services/supabase';

export default function HistoryScreen() {
  const [entries, setEntries] = useState<any[]>([]);

  useFocusEffect(
    useCallback(() => {
      fetchDecryptedHistory()
        .then(setEntries)
        .catch((error: unknown) => {
          Alert.alert(
            'History unavailable',
            error instanceof Error ? error.message : 'Could not load your check-ins.'
          );
        });
    }, [])
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Private Journal</Text>
      <Text style={styles.subtitle}>Decrypted locally on this device</Text>

      <FlatList
        data={entries}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: 32 }}
        ListEmptyComponent={
          <Text style={styles.empty}>No check-ins yet. Start with Today’s tab.</Text>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.date}>{item.date}</Text>
              <Text style={styles.mood}>{item.moodTag}</Text>
            </View>
            {item.note ? <Text style={styles.note}>"{item.note}"</Text> : null}
            <Text style={styles.reflection}>{item.reflection}</Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background, padding: 24, paddingTop: 56 },
  title: { fontSize: 26, fontWeight: '700', color: Colors.textPrimary },
  subtitle: { fontSize: 13, color: Colors.textSecondary, marginBottom: 20 },
  empty: { color: Colors.textSecondary, marginTop: 32, textAlign: 'center' },
  card: {
    backgroundColor: Colors.card, borderRadius: 16, padding: 18, marginBottom: 14,
    borderWidth: 1, borderColor: Colors.border,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  date: { fontSize: 12, color: Colors.textSecondary, fontWeight: '600' },
  mood: { fontSize: 12, color: Colors.accent, fontWeight: '700' },
  note: { fontStyle: 'italic', color: Colors.textSecondary, marginBottom: 8 },
  reflection: { fontSize: 15, lineHeight: 22, color: Colors.textPrimary },
});
