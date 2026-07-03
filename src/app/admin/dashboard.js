import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Stack } from 'expo-router';

export default function AdminDashboard() {
  const stats = [
    { label: 'Active Buses', value: '42', icon: 'directions-bus', color: '#1565C0' },
    { label: 'In Transit', value: '1,204', icon: 'school', color: '#00629d' },
    { label: 'Alerts Today', value: '3', icon: 'warning', color: '#E53935' },
    { label: 'On Duty', value: '45', icon: 'badge', color: '#FFB300' },
  ];

  return (
    <ScrollView style={styles.container}>
      <Stack.Screen options={{ title: 'Admin Overview', headerStyle: { backgroundColor: '#1565C0' }, headerTintColor: '#fff' }} />
      
      <Text style={styles.welcome}>Lincoln Elementary Dashboard</Text>
      
      <View style={styles.grid}>
        {stats.map((item, index) => (
          <View key={index} style={styles.statCard}>
            <MaterialIcons name={item.icon} size={28} color={item.color} />
            <Text style={styles.statVal}>{item.value}</Text>
            <Text style={styles.statLabel}>{item.label}</Text>
          </View>
        ))}
      </View>

      <Text style={styles.sectionTitle}>Recent Alerts</Text>
      <View style={styles.alertCard}>
        <MaterialIcons name="alt-route" size={24} color="#E53935" />
        <View style={{ marginLeft: 10, flex: 1 }}>
          <Text style={styles.alertTitle}>Route Deviation - Bus 19</Text>
          <Text style={styles.alertTime}>10 mins ago</Text>
        </View>
        <TouchableOpacity style={styles.viewBtn}><Text style={styles.viewBtnText}>View</Text></TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4faff', padding: 20 },
  welcome: { fontSize: 22, fontWeight: 'bold', color: '#0d1e25', marginBottom: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  statCard: { backgroundColor: 'white', width: '48%', padding: 20, borderRadius: 20, marginBottom: 15, elevation: 3, alignItems: 'center' },
  statVal: { fontSize: 24, fontWeight: 'bold', marginVertical: 5 },
  statLabel: { fontSize: 12, color: '#666' },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', marginVertical: 15 },
  alertCard: { flexDirection: 'row', backgroundColor: 'white', padding: 15, borderRadius: 15, alignItems: 'center', borderLeftWidth: 5, borderLeftColor: '#E53935' },
  alertTitle: { fontWeight: 'bold', fontSize: 14 },
  alertTime: { fontSize: 12, color: '#666' },
  viewBtn: { backgroundColor: '#f0f0f0', padding: 8, borderRadius: 10 },
  viewBtnText: { fontSize: 12, fontWeight: 'bold' }
});