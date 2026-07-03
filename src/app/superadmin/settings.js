import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { logout } from '../../services/authService';

export default function SuperSettings() {
  const router = useRouter();

  const options = [
    { title: 'API Integrations', icon: 'api' },
    { title: 'Role Permissions', icon: 'admin-panel-settings' },
    { title: 'Global Analytics', icon: 'query-stats' },
    { title: 'Compliance', icon: 'policy' },
  ];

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
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Platform Configuration</Text>
      {options.map((opt, i) => (
        <View key={i} style={styles.tile}>
          <MaterialIcons name={opt.icon} size={24} color="#727783" />
          <Text style={styles.tileText}>{opt.title}</Text>
          <Text style={styles.soon}>SOON</Text>
        </View>
      ))}
      <TouchableOpacity style={styles.signout} onPress={handleLogout}>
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
  signoutText: { color: 'red', fontWeight: 'bold' },
});
