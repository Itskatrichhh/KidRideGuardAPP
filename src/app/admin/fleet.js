import React from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

const BUSES = [
  { id: '#42', route: 'Northside Express', status: 'Active', driver: 'Sarah J.' },
  { id: '#17', route: 'Eastside Loop', status: 'Delayed', driver: 'Mike T.' },
  { id: '#08', route: 'South District', status: 'Offline', driver: 'Unassigned' },
];

export default function FleetManagement() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Fleet Overview</Text>
      <FlatList 
        data={BUSES}
        renderItem={({item}) => (
          <View style={styles.card}>
            <View style={styles.iconBox}><MaterialIcons name="directions-bus" size={24} color="#1565C0" /></View>
            <View style={{ flex: 1, marginLeft: 15 }}>
              <Text style={styles.busId}>Bus {item.id}</Text>
              <Text style={styles.route}>{item.route}</Text>
              <Text style={styles.driver}>Driver: {item.driver}</Text>
            </View>
            <View style={[styles.status, { backgroundColor: item.status === 'Active' ? '#E8F5E9' : '#FFEBEE' }]}>
              <Text style={{ color: item.status === 'Active' ? 'green' : 'red', fontWeight: 'bold', fontSize: 10 }}>{item.status}</Text>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4faff', padding: 20 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20, color: '#1565C0' },
  card: { backgroundColor: 'white', padding: 15, borderRadius: 15, flexDirection: 'row', alignItems: 'center', marginBottom: 10, elevation: 2 },
  iconBox: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#e3f2fd', justifyContent: 'center', alignItems: 'center' },
  busId: { fontSize: 16, fontWeight: 'bold' },
  route: { fontSize: 12, color: '#666' },
  driver: { fontSize: 12, color: '#1565C0', marginTop: 2 },
  status: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 }
});