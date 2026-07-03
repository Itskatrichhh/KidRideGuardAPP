import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Stack, useRouter, useLocalSearchParams } from 'expo-router';
import { verifyOtp, roleHomeRoute } from '../services/authService';

export default function OtpVerify() {
  const router = useRouter();
  const { phone } = useLocalSearchParams();
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleVerify = async () => {
    setError('');
    if (otp.length < 4) {
      setError('Enter the code you received.');
      return;
    }

    setLoading(true);
    try {
      const result = await verifyOtp(phone, otp);

      if (result.singleRole) {
        // Only one role on this number — go straight to their home screen.
        router.replace(roleHomeRoute(result.role));
      } else {
        // Multiple roles — let them pick which one to use this session.
        router.replace({
          pathname: '/role-selection',
          params: { tempToken: result.tempToken, roles: JSON.stringify(result.roles) },
        });
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Verification failed. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'Verify OTP' }} />
      <Text style={styles.title}>Enter the code</Text>
      <Text style={styles.subtitle}>Sent to +91 {phone}</Text>

      <TextInput
        placeholder="6-digit code"
        style={styles.input}
        keyboardType="number-pad"
        maxLength={6}
        value={otp}
        onChangeText={setOtp}
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <TouchableOpacity style={styles.btn} onPress={handleVerify} disabled={loading}>
        {loading ? <ActivityIndicator color="white" /> : <Text style={styles.btnText}>Verify</Text>}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 30, justifyContent: 'center', backgroundColor: '#f4faff' },
  title: { fontSize: 24, fontWeight: 'bold', color: '#1565C0', marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#666', marginBottom: 30 },
  input: { backgroundColor: 'white', padding: 15, borderRadius: 10, marginBottom: 15, borderWidth: 1, borderColor: '#ddd', letterSpacing: 4, fontSize: 20, textAlign: 'center' },
  error: { color: 'red', marginBottom: 10, textAlign: 'center' },
  btn: { backgroundColor: '#1565C0', padding: 18, borderRadius: 10, alignItems: 'center' },
  btnText: { fontWeight: 'bold', color: 'white' },
});
