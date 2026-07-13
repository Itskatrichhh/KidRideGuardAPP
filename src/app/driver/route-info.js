import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  ActivityIndicator, RefreshControl, Alert,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { getToday, getRoster } from '../../services/driverService';

export default function RouteInformation() {
  const router = useRouter();
  const [bus, setBus] = useState(null);
  const [stops, setStops] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const [todayData, rosterData] = await Promise.all([getToday(), getRoster()]);
      setBus(todayData.bus || null);
      setStops(todayData.stops || []);
      setStudents(rosterData.students || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load route information.');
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

  if (loading) {
    return <View style={styles.centered}><ActivityIndicator size="large" color="#1565C0" /></View>;
  }

  const sortedStops = [...stops].sort((a, b) => a.order - b.order);
  const unassigned = students.filter((s) => !stops.some((st) => st.id === s.stopId));

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <MaterialIcons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Route Information</Text>
          <Text style={styles.headerSub}>{bus ? `${bus.routeName} · ${bus.plateNumber}` : 'Your assigned route'}</Text>
        </View>
      </View>

      {error ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={load}>
            <Text style={{ color: 'white' }}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {sortedStops.length === 0 ? (
            <View style={styles.centered}>
              <MaterialIcons name="alt-route" size={48} color="#ccc" />
              <Text style={styles.emptyText}>No stops have been set up for your route yet.</Text>
            </View>
          ) : (
            sortedStops.map((stop, index, arr) => {
              const boarding = students.filter((s) => s.stopId === stop.id);
              return (
                <View key={stop.id} style={styles.stopRow}>
                  <View style={styles.stopLineCol}>
                    <View style={styles.stopCircle}>
                      <Text style={styles.stopNum}>{stop.order}</Text>
                    </View>
                    {index < arr.length - 1 && <View style={styles.stopLine} />}
                  </View>

                  <View style={styles.stopCard}>
                    <Text style={styles.stopName}>{stop.name}</Text>
                    {(stop.lat !== 0 || stop.lng !== 0) && (
                      <Text style={styles.stopCoords}>{stop.lat.toFixed(4)}, {stop.lng.toFixed(4)}</Text>
                    )}

                    <View style={styles.childrenDivider} />
                    {boarding.length === 0 ? (
                      <Text style={styles.noChildren}>No children assigned to this stop.</Text>
                    ) : (
                      boarding.map((child) => (
                        <View key={child.id} style={styles.childRow}>
                          <MaterialIcons name="person" size={16} color="#1565C0" />
                          <Text style={styles.childName}>{child.name}</Text>
                          {(child.class || child.section) && (
                            <Text style={styles.childMeta}>
                              {[child.class, child.section].filter(Boolean).join(' · ')}
                            </Text>
                          )}
                        </View>
                      ))
                    )}
                  </View>
                </View>
              );
            })
          )}

          {unassigned.length > 0 && (
            <View style={styles.unassignedCard}>
              <MaterialIcons name="warning" size={18} color="#E65100" />
              <Text style={styles.unassignedText}>
                {unassigned.length} student{unassigned.length !== 1 ? 's' : ''} on your bus {unassigned.length !== 1 ? 'have' : 'has'} no stop assigned yet — contact your admin.
              </Text>
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4faff' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30, gap: 12 },
  errorText: { color: 'red', textAlign: 'center' },
  emptyText: { color: '#aaa', textAlign: 'center', fontSize: 14 },
  retryBtn: { backgroundColor: '#1565C0', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20 },

  header: {
    backgroundColor: '#1565C0', paddingTop: 56, paddingBottom: 24,
    paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 14,
  },
  backBtn: { padding: 4 },
  headerTitle: { color: 'white', fontSize: 20, fontWeight: 'bold' },
  headerSub: { color: 'rgba(255,255,255,0.7)', fontSize: 12, marginTop: 2 },

  stopRow: { flexDirection: 'row', alignItems: 'flex-start' },
  stopLineCol: { width: 32, alignItems: 'center' },
  stopCircle: {
    width: 26, height: 26, borderRadius: 13,
    backgroundColor: '#1565C0', justifyContent: 'center', alignItems: 'center', marginTop: 4,
  },
  stopNum: { color: 'white', fontSize: 11, fontWeight: 'bold' },
  stopLine: { width: 2, flex: 1, backgroundColor: '#BBDEFB', marginVertical: 2, minHeight: 20 },

  stopCard: {
    flex: 1, marginLeft: 10, marginBottom: 16, backgroundColor: 'white',
    borderRadius: 16, padding: 14, elevation: 2,
  },
  stopName: { fontSize: 15, fontWeight: '700', color: '#1a1a1a' },
  stopCoords: { fontSize: 10, color: '#aaa', marginTop: 2 },
  childrenDivider: { height: 1, backgroundColor: '#EEF2F5', marginVertical: 10 },
  noChildren: { fontSize: 12, color: '#aaa', fontStyle: 'italic' },
  childRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 5, gap: 6 },
  childName: { fontSize: 13, fontWeight: '600', color: '#333', flex: 1 },
  childMeta: { fontSize: 11, color: '#888' },

  unassignedCard: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#FFF3E0', padding: 14, borderRadius: 14, marginTop: 4,
  },
  unassignedText: { color: '#E65100', fontSize: 12, flex: 1 },
});
