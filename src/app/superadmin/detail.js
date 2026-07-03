import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { getSchoolDetail } from '../../services/superadminService';

export default function SchoolDetail() {
  const { schoolId } = useLocalSearchParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!schoolId) return;
    getSchoolDetail(schoolId)
      .then(setData)
      .catch((err) => Alert.alert('Error', err.response?.data?.error || 'Failed to load school.'))
      .finally(() => setLoading(false));
  }, [schoolId]);

  if (loading) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title: 'School Details' }} />
        <ActivityIndicator size="large" color="#1565C0" />
      </View>
    );
  }

  if (!data) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title: 'School Details' }} />
        <Text style={{ color: '#666' }}>School not found.</Text>
      </View>
    );
  }

  const { school, stats } = data;

  return (
    <ScrollView style={styles.container}>
      <Stack.Screen options={{ title: school.name }} />

      <View style={styles.headerCard}>
        <Text style={styles.schoolName}>{school.name}</Text>
        <View style={[styles.statusBadge, { backgroundColor: school.status === 'active' ? '#FFB300' : '#E53935' }]}>
          <Text style={styles.statusText}>{school.status === 'active' ? 'Active' : 'Suspended'}</Text>
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={styles.statNum}>{stats?.totalBuses ?? '—'}</Text>
          <Text style={styles.statLabel}>Buses</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statNum}>{stats?.totalStudents ?? '—'}</Text>
          <Text style={styles.statLabel}>Students</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statNum}>{stats?.totalDrivers ?? '—'}</Text>
          <Text style={styles.statLabel}>Drivers</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Contact</Text>
        <View style={styles.row}>
          <MaterialIcons name="phone" size={16} color="#1565C0" />
          <Text style={styles.cardVal}>{school.contactPhone}</Text>
        </View>
        <View style={styles.row}>
          <MaterialIcons name="email" size={16} color="#1565C0" />
          <Text style={styles.cardVal}>{school.contactEmail}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Address</Text>
        <View style={styles.row}>
          <MaterialIcons name="place" size={16} color="#1565C0" />
          <Text style={styles.cardVal}>{school.address}</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4faff' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  headerCard: { backgroundColor: '#1565C0', padding: 30, paddingTop: 40, alignItems: 'center' },
  schoolName: { color: 'white', fontSize: 22, fontWeight: 'bold', textAlign: 'center' },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 10, marginTop: 10 },
  statusText: { color: 'white', fontWeight: 'bold', fontSize: 12 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-around', margin: 20 },
  statBox: { backgroundColor: 'white', padding: 20, borderRadius: 15, alignItems: 'center', width: '30%', elevation: 2 },
  statNum: { fontSize: 20, fontWeight: 'bold', color: '#1565C0' },
  statLabel: { fontSize: 11, color: '#666', marginTop: 4 },
  card: { backgroundColor: 'white', marginHorizontal: 20, marginBottom: 15, padding: 20, borderRadius: 15 },
  cardTitle: { color: '#666', fontSize: 11, fontWeight: 'bold', marginBottom: 10, textTransform: 'uppercase' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  cardVal: { fontSize: 15, color: '#37474F' },
});
