import React, { useState } from 'react';
import {
  View, Text, TextInput, StyleSheet, TouchableOpacity,
  ScrollView, Alert, ActivityIndicator,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { addSchool } from '../../services/superadminService';

export default function RegisterSchool() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    address: '',
    contactPhone: '',
    contactEmail: '',
  });

  const set = (key) => (val) => setForm((f) => ({ ...f, [key]: val }));

  const handleRegister = async () => {
    const { name, address, contactPhone, contactEmail } = form;
    if (!name.trim() || !address.trim() || !contactPhone.trim() || !contactEmail.trim()) {
      Alert.alert('Required', 'All fields are required.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(contactPhone.trim())) {
      Alert.alert('Invalid', 'Enter a valid 10-digit contact phone number.');
      return;
    }
    if (!contactEmail.includes('@')) {
      Alert.alert('Invalid', 'Enter a valid email address.');
      return;
    }

    setSaving(true);
    try {
      await addSchool({
        name: name.trim(),
        address: address.trim(),
        contactPhone: contactPhone.trim(),
        contactEmail: contactEmail.trim(),
      });
      Alert.alert('Done', `${name} has been registered.`, [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to register school.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Stack.Screen options={{ title: 'Register New School' }} />

      <Text style={styles.label}>School Name *</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. Lincoln Elementary"
        value={form.name}
        onChangeText={set('name')}
      />

      <Text style={styles.label}>Address *</Text>
      <TextInput
        style={styles.input}
        placeholder="City, State"
        value={form.address}
        onChangeText={set('address')}
      />

      <Text style={styles.label}>Contact Phone *</Text>
      <TextInput
        style={styles.input}
        placeholder="10-digit number"
        keyboardType="number-pad"
        maxLength={10}
        value={form.contactPhone}
        onChangeText={set('contactPhone')}
      />

      <Text style={styles.label}>Contact Email *</Text>
      <TextInput
        style={styles.input}
        placeholder="admin@school.edu"
        keyboardType="email-address"
        autoCapitalize="none"
        value={form.contactEmail}
        onChangeText={set('contactEmail')}
      />

      <TouchableOpacity style={styles.saveBtn} onPress={handleRegister} disabled={saving}>
        {saving
          ? <ActivityIndicator color="white" />
          : <Text style={styles.saveText}>Register School</Text>
        }
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'white', padding: 25 },
  label: { fontWeight: 'bold', marginTop: 20, color: '#424752' },
  input: { borderBottomWidth: 1, borderBottomColor: '#ddd', paddingVertical: 10, fontSize: 16, marginBottom: 4 },
  saveBtn: { backgroundColor: '#1565C0', padding: 18, borderRadius: 50, alignItems: 'center', marginTop: 40, marginBottom: 40 },
  saveText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
});
