import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  ActivityIndicator, Alert, RefreshControl,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { getDashboard, acknowledgeSos, resolveSos } from '../../services/adminService';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await getDashboard();
      setStats(data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load dashboard.');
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

  const handleSosAction = (alert) => {
    const options = [];
    if (alert.status === 'active') {
      options.push({
        text: 'Acknowledge',
        onPress: () => confirmSosAction(alert.id, 'acknowledge'),
      });
    }
    if (alert.status !== 'resolved') {
      options.push({
        text: 'Mark Resolved',
        style: 'destructive',
        onPress: () => confirmSosAction(alert.id, 'resolve'),
      });
    }
    options.push({ text: 'Cancel', style: 'cancel' });
    Alert.alert(`SOS — Bus ${alert.busId || 'Unknown'}`, `Status: ${alert.status}`, options);
  };

  const confirmSosAction = async (alertId, action) => {
    try {
      if (action === 'acknowledge') await acknowledgeSos(alertId);
      else await resolveSos(alertId);
      await load();
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Action failed.');
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1565C0" />
      </View>
    );
  }

  const statCards = [
    { label: 'Total Buses', value: stats?.totalBuses ?? '—', icon: 'directions-bus', color: '#1565C0' },
    { label: 'Total Students', value: stats?.totalStudents ?? '—', icon: 'school', color: '#00629d' },
    { label: 'Active SOS', value: stats?.activeSosCount ?? '—', icon: 'warning', color: '#E53935' },
  ];

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <View style={styles.grid}>
        {statCards.map((item, i) => (
          <View key={i} style={styles.statCard}>
            <MaterialIcons name={item.icon} size={28} color={item.color} />
            <Text style={styles.statVal}>{item.value}</Text>
            <Text style={styles.statLabel}>{item.label}</Text>
          </View>
        ))}
      </View>

      <Text style={styles.sectionTitle}>Active SOS Alerts</Text>

      {stats?.recentAlerts?.length === 0 && (
        <View style={styles.emptyCard}>
          <MaterialIcons name="check-circle" size={32} color="#43A047" />
          <Text style={styles.emptyText}>No active alerts</Text>
        </View>
      )}

      {stats?.recentAlerts?.map((alert) => (
        <View key={alert.id} style={styles.alertCard}>
          <MaterialIcons name="warning" size={24} color="#E53935" />
          <View style={{ marginLeft: 10, flex: 1 }}>
            <Text style={styles.alertTitle}>
              Bus {alert.busId || 'Unknown'} — {alert.status}
            </Text>
            <Text style={styles.alertTime}>
              {alert.location ? `${alert.location.lat?.toFixed(4)}, ${alert.location.lng?.toFixed(4)}` : 'Location unavailable'}
            </Text>
          </View>
          <TouchableOpacity style={styles.viewBtn} onPress={() => handleSosAction(alert)}>
            <Text style={styles.viewBtnText}>
              {alert.status === 'active' ? 'Respond' : 'View'}
            </Text>
          </TouchableOpacity>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4faff', padding: 20 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  error: { color: '#E53935', textAlign: 'center', marginBottom: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 10 },
  statCard: { backgroundColor: 'white', width: '48%', padding: 20, borderRadius: 20, marginBottom: 15, elevation: 3, alignItems: 'center' },
  statVal: { fontSize: 24, fontWeight: 'bold', marginVertical: 5 },
  statLabel: { fontSize: 12, color: '#666' },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', marginVertical: 15 },
  alertCard: { flexDirection: 'row', backgroundColor: 'white', padding: 15, borderRadius: 15, alignItems: 'center', borderLeftWidth: 5, borderLeftColor: '#E53935', marginBottom: 10 },
  alertTitle: { fontWeight: 'bold', fontSize: 14 },
  alertTime: { fontSize: 12, color: '#666' },
  viewBtn: { backgroundColor: '#E53935', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  viewBtnText: { fontSize: 12, fontWeight: 'bold', color: 'white' },
  emptyCard: { backgroundColor: 'white', padding: 30, borderRadius: 15, alignItems: 'center' },
  emptyText: { color: '#666', marginTop: 8 },
});
