import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

export default function SuperSettings() {
  const options = [
    { title: 'API Integrations', icon: 'api' },
    { title: 'Role Permissions', icon: 'admin-panel-settings' },
    { title: 'Global Analytics', icon: 'query-stats' },
    { title: 'Compliance', icon: 'policy' },
  ];

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Platform Configuration</Text>
      {options.map((opt, i) => (
        <View key={i} style={styles.tile}>
          <MaterialIcons name={opt.icon} size={24} color="#727783" />
          <Text style={styles.tileText}>{opt.title}</Text>
          <Text style={styles.soon}>SOON</Text>
        </View>
      ))}
      <TouchableOpacity style={styles.signout}>
        <MaterialIcons name="logout" size={20} color="red" />
        <Text style={styles.signoutText}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4faff', padding: 25, paddingTop: 60 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 30 },
  tile: { flexDirection: 'row', backgroundColor: 'white', padding: 20, borderRadius: 15, marginBottom: 10, alignItems: 'center', opacity: 0.6 },
  tileText: { flex: 1, marginLeft: 15, fontWeight: '600' },
  soon: { fontSize: 8, color: '#666', fontWeight: 'bold' },
  signout: { marginTop: 40, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10 },
  signoutText: { color: 'red', fontWeight: 'bold' }
});