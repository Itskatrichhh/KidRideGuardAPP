import React from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

export default function ActivityLog() {
  const logs = [
    { id: '1', action: 'New School Registered', target: 'Oakridge Int.', time: '2 mins ago' },
    { id: '2', action: 'Admin Login', target: 'SCH-4021', time: '1 hour ago' },
    { id: '3', action: 'SOS Triggered', target: 'Bus 42 (Resolved)', time: 'Yesterday' },
  ];

  return (
    <View style={styles.container}>
      <Text style={styles.title}>System Activity</Text>
      <FlatList data={logs} renderItem={({item}) => (
        <View style={styles.row}>
          <View style={styles.dot} />
          <View style={{flex: 1, marginLeft: 15}}>
            <Text style={styles.action}>{item.action}</Text>
            <Text style={styles.target}>{item.target}</Text>
          </View>
          <Text style={styles.time}>{item.time}</Text>
        </View>
      )} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4faff', padding: 25, paddingTop: 60 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20 },
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 25 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#1565C0' },
  action: { fontWeight: 'bold' }, target: { fontSize: 12, color: '#666' },
  time: { fontSize: 10, color: '#999' }
});