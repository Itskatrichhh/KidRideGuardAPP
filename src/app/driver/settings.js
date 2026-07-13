import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { logout } from '../../services/authService';

export default function DriverSettings() {
  const router = useRouter();

  const options = [
    { title: 'Notification Preferences', icon: 'notifications-active', route: '/driver/notification-preferences' },
    { title: 'Route Information', icon: 'alt-route', route: '/driver/route-info' },
    { title: 'Vehicle Details', icon: 'directions-bus', route: '/driver/vehicle-details' },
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
      <Text style={styles.title}>Settings</Text>
      {options.map((opt, i) => (
        <TouchableOpacity
          key={i}
          style={styles.tile}
          onPress={() => router.push(opt.route)}
          activeOpacity={0.75}
        >
          <View style={styles.tileIcon}>
            <MaterialIcons name={opt.icon} size={22} color="#1565C0" />
          </View>
          <Text style={styles.tileText}>{opt.title}</Text>
          <MaterialIcons name="chevron-right" size={22} color="#1565C0" />
        </TouchableOpacity>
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
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 30, color: '#1565C0' },
  tile: { flexDirection: 'row', backgroundColor: 'white', padding: 18, borderRadius: 15, marginBottom: 10, alignItems: 'center' },
  tileIcon: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#E3F2FD', justifyContent: 'center', alignItems: 'center', marginRight: 14,
  },
  tileText: { flex: 1, fontWeight: '700', color: '#1565C0', fontSize: 15 },
  signout: { marginTop: 40, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10 },
  signoutText: { color: 'red', fontWeight: 'bold' },
});
