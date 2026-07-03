import React, { useState } from 'react';
import { View, Text, StyleSheet, Switch, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

export default function ParentSettings() {
  const [push, setPush] = useState(true);
  const [email, setEmail] = useState(false);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Settings</Text>
      
      <View style={styles.section}>
        <Text style={styles.sectionHeader}>Alert Preferences</Text>
        <View style={styles.row}>
          <Text>Push Notifications</Text>
          <Switch value={push} onValueChange={setPush} trackColor={{ true: '#1565C0' }} />
        </View>
        <View style={styles.row}>
          <Text>Email Alerts</Text>
          <Switch value={email} onValueChange={setEmail} trackColor={{ true: '#1565C0' }} />
        </View>
      </View>

      <TouchableOpacity style={styles.supportCard}>
        <MaterialIcons name="support-agent" size={30} color="#FFB300" />
        <Text style={styles.supportTitle}>Need Assistance?</Text>
        <Text style={styles.supportSub}>Contact your driver or school admin</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.logoutBtn}>
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4faff', padding: 25, paddingTop: 60 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#1565C0', marginBottom: 30 },
  section: { backgroundColor: 'white', borderRadius: 20, padding: 20, elevation: 2 },
  sectionHeader: { fontWeight: 'bold', color: '#666', marginBottom: 15 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  supportCard: { backgroundColor: 'white', borderRadius: 20, padding: 25, marginTop: 20, alignItems: 'center', elevation: 2 },
  supportTitle: { fontSize: 18, fontWeight: 'bold', marginTop: 10 },
  supportSub: { fontSize: 12, color: '#666' },
  logoutBtn: { marginTop: 40, alignItems: 'center' },
  logoutText: { color: '#E53935', fontWeight: 'bold' }
});