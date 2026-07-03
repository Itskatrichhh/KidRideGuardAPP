import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useChild } from '../../contexts/ChildContext';
import { getChildToday, getChildHistory } from '../../services/parentService';
import ChildSwitcher from '../../components/ChildSwitcher';

function formatDate(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
}

export default function ChildProfile() {
  const { selectedChild, loading: childrenLoading } = useChild();
  const [status, setStatus] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!selectedChild) return;
    setError('');
    try {
      const [statusResult, historyResult] = await Promise.all([
        getChildToday(selectedChild.id),
        getChildHistory(selectedChild.id, 7),
      ]);
      setStatus(statusResult);
      setHistory(historyResult);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load profile.');
    }
  }, [selectedChild]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      await load();
      setLoading(false);
    })();
  }, [load]);

  if (childrenLoading || loading) {
    return <View style={styles.centered}><ActivityIndicator size="large" color="#1565C0" /></View>;
  }

  if (!selectedChild || error || !status) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{error || 'No child selected.'}</Text>
      </View>
    );
  }

  const { student, bus, stop } = status;

  return (
    <ScrollView style={styles.container}>
      <ChildSwitcher />

      <View style={styles.header}>
        <View style={styles.avatarFallback}>
          <Text style={styles.avatarInitial}>{student.name[0]}</Text>
        </View>
        <View style={styles.idBadge}>
          <Text style={styles.idText}>{student.id.slice(0, 8).toUpperCase()}</Text>
        </View>
        <Text style={styles.name}>{student.name}</Text>
      </View>

      <View style={styles.section}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            <MaterialIcons name="route" size={16} /> Route Info
          </Text>
          <Text style={styles.cardLabel}>Bus</Text>
          <Text style={styles.cardValue}>{bus.routeName} ({bus.plateNumber})</Text>
          <View style={styles.divider} />
          <Text style={styles.cardLabel}>Driver</Text>
          <Text style={styles.cardValue}>{bus.driverName || 'Not available'}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            <MaterialIcons name="pin-drop" size={16} /> Assigned Stop
          </Text>
          <Text style={styles.cardValue}>{stop?.name || 'Not assigned yet'}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            <MaterialIcons name="history" size={16} /> Last 7 Days
          </Text>
          {history.length === 0 ? (
            <Text style={styles.cardLabel}>No recorded arrivals yet.</Text>
          ) : (
            history.map((h) => (
              <View key={h.id} style={styles.historyRow}>
                <Text style={styles.historyDate}>{formatDate(h.date)}</Text>
                <Text style={styles.historyType}>
                  {h.tripType === 'morning' ? 'Morning' : 'Afternoon'}
                </Text>
              </View>
            ))
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4faff' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f4faff', padding: 20 },
  errorText: { color: 'red', textAlign: 'center' },
  header: { backgroundColor: '#1565C0', alignItems: 'center', paddingBottom: 40, paddingTop: 20, borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
  avatarFallback: { width: 120, height: 120, borderRadius: 60, borderWidth: 4, borderColor: 'white', marginTop: 20, backgroundColor: '#42A5F5', justifyContent: 'center', alignItems: 'center' },
  avatarInitial: { color: 'white', fontSize: 40, fontWeight: 'bold' },
  idBadge: { backgroundColor: '#FFB300', paddingHorizontal: 15, paddingVertical: 5, borderRadius: 15, marginTop: -15, elevation: 5 },
  idText: { fontWeight: 'bold', fontSize: 12 },
  name: { color: 'white', fontSize: 24, fontWeight: 'bold', marginTop: 10 },
  section: { padding: 20 },
  card: { backgroundColor: 'white', padding: 20, borderRadius: 20, marginBottom: 15, elevation: 3 },
  cardTitle: { color: '#1565C0', fontWeight: 'bold', marginBottom: 10 },
  cardLabel: { fontSize: 10, color: '#666', marginTop: 10 },
  cardValue: { fontSize: 16, fontWeight: 'bold' },
  divider: { height: 1, backgroundColor: '#eee', marginVertical: 10 },
  historyRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  historyDate: { color: '#333' },
  historyType: { color: '#666', fontWeight: '600' },
});
