import React from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

export default function ParentAlerts() {
  const alerts = [
    { id: '1', title: 'Bus Delayed', desc: 'Traffic on Main St. Expected 10m delay.', time: '08:15 AM', type: 'warning' },
    { id: '2', title: 'Boarding Complete', desc: 'Emma has safely boarded Bus 12.', time: '07:45 AM', type: 'success' },
  ];
  return (
    <View style={styles.container}>
      <Text style={styles.header}>Notifications</Text>
      <FlatList data={alerts} renderItem={({item}) => (
        <View style={styles.card}>
          <MaterialIcons name={item.type === 'warning' ? 'warning' : 'check-circle'} size={24} color={item.type === 'warning' ? '#E53935' : '#1565C0'} />
          <View style={{marginLeft: 15, flex: 1}}>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.desc}>{item.desc}</Text>
          </View>
          <Text style={styles.time}>{item.time}</Text>
        </View>
      )} />
    </View>
  );
}
const styles = StyleSheet.create({ 
  container: { flex: 1, backgroundColor: '#f4faff', padding: 20, paddingTop: 60 },
  header: { fontSize: 24, fontWeight: 'bold', marginBottom: 20, color: '#1565C0' },
  card: { flexDirection: 'row', backgroundColor: 'white', padding: 15, borderRadius: 15, marginBottom: 10, alignItems: 'center' },
  title: { fontWeight: 'bold' }, desc: { fontSize: 12, color: '#666' }, time: { fontSize: 10, color: '#999' }
});