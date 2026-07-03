import React from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Stack, useRouter } from 'expo-router';

export default function RegisterSchool() {
  const router = useRouter();

  return (
    <ScrollView style={styles.container}>
      <Stack.Screen options={{ title: 'Register New School' }} />
      <Text style={styles.label}>School Name</Text>
      <TextInput style={styles.input} placeholder="e.g. Lincoln Elementary" />
      
      <Text style={styles.label}>District / City</Text>
      <TextInput style={styles.input} placeholder="Enter city" />

      <Text style={styles.label}>Board Type</Text>
      <View style={styles.row}>
        {['CBSE', 'ICSE', 'State'].map(board => (
          <TouchableOpacity key={board} style={styles.chip}><Text>{board}</Text></TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={styles.saveBtn} onPress={() => router.back()}>
        <Text style={styles.saveText}>Register School</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'white', padding: 25 },
  label: { fontWeight: 'bold', marginTop: 20, color: '#424752' },
  input: { borderBottomWidth: 1, borderBottomColor: '#ddd', paddingVertical: 10, fontSize: 16 },
  row: { flexDirection: 'row', gap: 10, marginTop: 10 },
  chip: { padding: 10, borderWidth: 1, borderColor: '#ddd', borderRadius: 20 },
  saveBtn: { backgroundColor: '#1565C0', padding: 18, borderRadius: 50, alignItems: 'center', marginTop: 40 },
  saveText: { color: 'white', fontWeight: 'bold', fontSize: 16 }
});