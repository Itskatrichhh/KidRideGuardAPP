import React, { useState } from 'react';
import { View, Text, StyleSheet, Switch, TouchableOpacity, Linking, Alert } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { registerForPushNotifications, clearPushToken } from '../../services/pushNotifications';
import { logout } from '../../services/authService';

export default function ParentSettings() {
  const router = useRouter();
  const [push, setPush] = useState(true); // assumes on, since _layout.tsx registers on login
  const [busy, setBusy] = useState(false);

  const handleTogglePush = async (value) => {
    setPush(value);
    setBusy(true);
    try {
      if (value) {
        await registerForPushNotifications();
      } else {
        await clearPushToken();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/');
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Settings</Text>

      <View style={styles.section}>
        <Text style={styles.sectionHeader}>Alert Preferences</Text>
        <View style={styles.row}>
          <Text>Push Notifications</Text>
          <Switch
            value={push}
            onValueChange={handleTogglePush}
            disabled={busy}
            trackColor={{ true: '#1565C0' }}
          />
        </View>
      </View>

      <TouchableOpacity
        style={styles.supportCard}
        onPress={() => Linking.openURL('tel:+917022036867')}
      >
        <MaterialIcons name="support-agent" size={30} color="#FFB300" />
        <Text style={styles.supportTitle}>Need Assistance?</Text>
        <Text style={styles.supportSub}>Contact your school admin</Text>
      </TouchableOpacity>

      {/* Logout intentionally lives only in AppHeader (top of every screen) —
          having it here too would be a second, redundant control doing the
          same thing. */}
      <TouchableOpacity style={styles.signout} onPress={handleLogout}>
        <MaterialIcons name="logout" size={20} color="red" />
        <Text style={styles.signoutText}>Sign Out</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4faff', padding: 25, paddingTop: 60 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#1565C0', marginBottom: 30 },
  section: { backgroundColor: 'white', borderRadius: 20, padding: 20, elevation: 2 },
  sectionHeader: { fontWeight: 'bold', color: '#666', marginBottom: 15 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 15 },
  supportCard: { backgroundColor: 'white', borderRadius: 20, padding: 25, marginTop: 20, alignItems: 'center', elevation: 2 },
  supportTitle: { fontSize: 18, fontWeight: 'bold', marginTop: 10 },
  supportSub: { fontSize: 12, color: '#666' },
  signout: { marginTop: 40, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10 },
  signoutText: { color: 'red', fontWeight: 'bold' },
});
