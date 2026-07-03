import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { requestOtp } from '../services/authService';

const PHONE_REGEX = /^[6-9]\d{9}$/;

export default function PhoneEntry() {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleContinue = async () => {
    setError('');
    if (!PHONE_REGEX.test(phone)) {
      setError('Enter a valid 10-digit mobile number.');
      return;
    }

    setLoading(true);
    try {
      await requestOtp(phone);
      router.push({ pathname: '/otp-verify', params: { phone } });
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to send OTP. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'Sign In' }} />
      <Text style={styles.title}>Enter your mobile number</Text>
      <Text style={styles.subtitle}>We'll send a one-time code to verify it's you.</Text>

      <View style={styles.inputRow}>
        <Text style={styles.prefix}>+91</Text>
        <TextInput
          placeholder="10-digit number"
          style={styles.input}
          keyboardType="number-pad"
          maxLength={10}
          value={phone}
          onChangeText={setPhone}
        />
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <TouchableOpacity style={styles.btn} onPress={handleContinue} disabled={loading}>
        {loading ? <ActivityIndicator color="white" /> : <Text style={styles.btnText}>Send OTP</Text>}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 30, justifyContent: 'center', backgroundColor: '#f4faff' },
  title: { fontSize: 24, fontWeight: 'bold', color: '#1565C0', marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#666', marginBottom: 30 },
  inputRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', borderRadius: 10, borderWidth: 1, borderColor: '#ddd', marginBottom: 15 },
  prefix: { paddingHorizontal: 15, fontWeight: 'bold', color: '#333' },
  input: { flex: 1, padding: 15 },
  error: { color: 'red', marginBottom: 10 },
  btn: { backgroundColor: '#1565C0', padding: 18, borderRadius: 10, alignItems: 'center' },
  btnText: { fontWeight: 'bold', color: 'white' },
});
