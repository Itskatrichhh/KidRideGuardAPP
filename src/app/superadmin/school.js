import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  TextInput, Alert, ActivityIndicator, RefreshControl,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { getSchools, setSchoolStatus } from '../../services/superadminService';

export default function SchoolManagement() {
  const router = useRouter();
  const [schools, setSchools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await getSchools();
      setSchools(data.schools || []);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to load schools.');
    }
  }, []);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleStatusToggle = (school) => {
    const next = school.status === 'active' ? 'suspended' : 'active';
    Alert.alert(
      `${next === 'suspended' ? 'Suspend' : 'Reactivate'} School`,
      `${next === 'suspended' ? 'Suspend' : 'Reactivate'} ${school.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: next === 'suspended' ? 'Suspend' : 'Reactivate',
          style: next === 'suspended' ? 'destructive' : 'default',
          onPress: async () => {
            try {
              await setSchoolStatus(school.id, next);
              await load();
            } catch (err) {
              Alert.alert('Error', err.response?.data?.error || 'Failed to update status.');
            }
          },
        },
      ]
    );
  };

  const filtered = schools.filter(
    (s) =>
      s.name?.toLowerCase().includes(search.toLowerCase()) ||
      s.address?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color="#1565C0" /></View>;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Schools</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => router.push('/superadmin/register')}
        >
          <MaterialIcons name="add" size={24} color="white" />
        </TouchableOpacity>
      </View>

      <TextInput
        placeholder="Search schools..."
        style={styles.search}
        value={search}
        onChangeText={setSearch}
      />

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <MaterialIcons name="school" size={40} color="#ccc" />
            <Text style={styles.emptyText}>No schools yet.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            onPress={() => router.push({ pathname: '/superadmin/detail', params: { schoolId: item.id } })}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.loc}>{item.address} • {item.id}</Text>
            </View>
            <View style={styles.cardRight}>
              <View style={[styles.pill, { backgroundColor: item.status === 'active' ? '#E8F5E9' : '#FFEBEE' }]}>
                <Text style={{ color: item.status === 'active' ? 'green' : 'red', fontWeight: 'bold', fontSize: 11 }}>
                  {item.status === 'active' ? 'Active' : 'Suspended'}
                </Text>
              </View>
              <TouchableOpacity onPress={() => handleStatusToggle(item)} style={styles.toggleBtn}>
                <MaterialIcons
                  name={item.status === 'active' ? 'pause-circle-outline' : 'play-circle-outline'}
                  size={22}
                  color={item.status === 'active' ? '#E53935' : '#43A047'}
                />
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4faff', padding: 20, paddingTop: 50 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#1565C0' },
  addBtn: { backgroundColor: '#1565C0', padding: 10, borderRadius: 15 },
  search: { backgroundColor: 'white', padding: 15, borderRadius: 12, marginBottom: 20, elevation: 2 },
  card: { backgroundColor: 'white', padding: 20, borderRadius: 15, flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  name: { fontSize: 16, fontWeight: 'bold' },
  loc: { fontSize: 12, color: '#666', marginTop: 2 },
  cardRight: { alignItems: 'flex-end', gap: 6 },
  pill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  toggleBtn: { padding: 4 },
  emptyCard: { alignItems: 'center', padding: 40 },
  emptyText: { color: '#999', marginTop: 10 },
});
