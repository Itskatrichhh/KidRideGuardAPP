import React from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, TextInput } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

export default function SchoolManagement() {
  const router = useRouter();
  const schools = [
    { id: 'SCH-4021', name: 'Greenwood High', location: 'Bangalore', status: 'Active' },
    { id: 'SCH-8832', name: 'Oakridge International', location: 'Hyderabad', status: 'Active' },
    { id: 'SCH-1109', name: 'Sunrise Academy', location: 'Pune', status: 'Suspended' },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Schools</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => router.push('/superadmin/register')}>
          <MaterialIcons name="add" size={24} color="white" />
        </TouchableOpacity>
      </View>

      <TextInput placeholder="Search schools..." style={styles.search} />

      <FlatList 
        data={schools}
        renderItem={({item}) => (
          <View style={styles.card}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.loc}>{item.location} • {item.id}</Text>
            </View>
            <View style={[styles.pill, { backgroundColor: item.status === 'Active' ? '#E8F5E9' : '#FFEBEE' }]}>
              <Text style={{ color: item.status === 'Active' ? 'green' : 'red', fontWeight: 'bold' }}>{item.status}</Text>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4faff', padding: 20, paddingTop: 50 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#1565C0' },
  addBtn: { backgroundColor: '#1565C0', padding: 10, borderRadius: 15 },
  search: { backgroundColor: 'white', padding: 15, borderRadius: 12, marginBottom: 20, elevation: 2 },
  card: { backgroundColor: 'white', padding: 20, borderRadius: 15, flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  name: { fontSize: 16, fontWeight: 'bold' },
  loc: { fontSize: 12, color: '#666' },
  pill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 }
});
