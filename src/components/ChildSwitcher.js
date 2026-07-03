import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { useChild } from '../contexts/ChildContext';

export default function ChildSwitcher() {
  const { students, selectedId, selectChild } = useChild();

  // Only one child — nothing to switch between, don't clutter the UI.
  if (students.length <= 1) return null;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.container}
      contentContainerStyle={{ paddingHorizontal: 15 }}
    >
      {students.map((s) => {
        const active = s.id === selectedId;
        return (
          <TouchableOpacity
            key={s.id}
            style={[styles.chip, active && styles.activeChip]}
            onPress={() => selectChild(s.id)}
          >
            <Text style={[styles.chipText, active && styles.activeChipText]}>{s.name}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { maxHeight: 50, backgroundColor: 'white' },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#E3F2FD',
    marginVertical: 8,
    marginRight: 8,
  },
  activeChip: { backgroundColor: '#1565C0' },
  chipText: { color: '#1565C0', fontWeight: '600' },
  activeChipText: { color: 'white' },
});
