import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, Switch, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { registerForPushNotifications, clearPushToken } from '../../services/pushNotifications';
import { getNotificationPrefs, updateNotificationPrefs } from '../../services/driverService';

const PREF_ITEMS = [
  { key: 'tripUpdates', label: 'Trip Updates', desc: 'Confirmations when a trip starts or ends', icon: 'play-circle-outline' },
  { key: 'routeChanges', label: 'Route Changes', desc: 'A stop is added, removed, or reordered on your route', icon: 'alt-route' },
  { key: 'sosAlertConfirmations', label: 'SOS Alert Confirmations', desc: 'Confirmation that your SOS reached the school admin', icon: 'sos' },
  { key: 'attendanceReminders', label: 'Attendance Reminders', desc: 'Reminder to mark attendance once a trip starts', icon: 'checklist' },
  { key: 'adminAnnouncements', label: 'Admin Announcements', desc: 'Messages and announcements from your school admin', icon: 'campaign' },
];

export default function NotificationPreferences() {
  const router = useRouter();
  const [push, setPush] = useState(true);
  const [prefs, setPrefs] = useState({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [savingKey, setSavingKey] = useState(null);

  const load = useCallback(async () => {
    try {
      const data = await getNotificationPrefs();
      setPrefs(data.prefs || {});
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to load notification preferences.');
    }
  }, []);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [load]);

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

  const handleTogglePref = async (key, value) => {
    setPrefs((p) => ({ ...p, [key]: value }));
    setSavingKey(key);
    try {
      await updateNotificationPrefs({ [key]: value });
    } catch (err) {
      // Revert on failure — the server rejected the change.
      setPrefs((p) => ({ ...p, [key]: !value }));
      Alert.alert('Error', err.response?.data?.error || 'Failed to save preference.');
    } finally {
      setSavingKey(null);
    }
  };

  if (loading) {
    return <View style={styles.centered}><ActivityIndicator size="large" color="#1565C0" /></View>;
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <MaterialIcons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Notification Preferences</Text>
          <Text style={styles.headerSub}>Manage what you get notified about</Text>
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.section}>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>Push Notifications</Text>
              <Text style={styles.rowDesc}>Master switch — turning this off silences everything below</Text>
            </View>
            <Switch
              value={push}
              onValueChange={handleTogglePush}
              disabled={busy}
              trackColor={{ true: '#1565C0' }}
            />
          </View>
        </View>

        <Text style={styles.sectionHeader}>Notification Types</Text>
        <View style={styles.section}>
          {PREF_ITEMS.map((item, i) => (
            <View key={item.key} style={[styles.row, i < PREF_ITEMS.length - 1 && styles.rowDivider]}>
              <View style={styles.rowIcon}>
                <MaterialIcons name={item.icon} size={20} color="#1565C0" />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.rowLabel}>{item.label}</Text>
                <Text style={styles.rowDesc}>{item.desc}</Text>
              </View>
              {savingKey === item.key ? (
                <ActivityIndicator size="small" color="#1565C0" />
              ) : (
                <Switch
                  value={prefs[item.key] !== false}
                  onValueChange={(v) => handleTogglePref(item.key, v)}
                  disabled={!push}
                  trackColor={{ true: '#1565C0' }}
                />
              )}
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4faff' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  header: {
    backgroundColor: '#1565C0', paddingTop: 56, paddingBottom: 24,
    paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 14,
  },
  backBtn: { padding: 4 },
  headerTitle: { color: 'white', fontSize: 20, fontWeight: 'bold' },
  headerSub: { color: 'rgba(255,255,255,0.7)', fontSize: 12, marginTop: 2 },

  body: { padding: 20 },
  sectionHeader: { fontWeight: 'bold', color: '#666', marginBottom: 10, marginTop: 20, fontSize: 13 },
  section: { backgroundColor: 'white', borderRadius: 18, paddingHorizontal: 16, elevation: 2 },

  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16 },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: '#EEF2F5' },
  rowIcon: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#E3F2FD', justifyContent: 'center', alignItems: 'center',
  },
  rowLabel: { fontWeight: '600', color: '#1a1a1a', fontSize: 14 },
  rowDesc: { fontSize: 11, color: '#888', marginTop: 2 },
});
