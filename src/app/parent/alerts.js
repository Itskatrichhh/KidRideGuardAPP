import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator, RefreshControl } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { getAlerts } from '../../services/parentService';

const ICON_BY_TYPE = {
  arrival: { name: 'check-circle', color: '#1565C0' },
  sos: { name: 'warning', color: '#E53935' },
  trip_started: { name: 'directions-bus', color: '#FFB300' },
};

function formatTime(ts) {
  if (!ts) return '';
  const date = ts._seconds ? new Date(ts._seconds * 1000) : new Date(ts);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function ParentAlerts() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const list = await getAlerts();
      setAlerts(list);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load notifications.');
    }
  }, []);

  useEffect(() => {
    (async () => {
      setLoading(true);
      await load();
      setLoading(false);
    })();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  if (loading) {
    return <View style={styles.centered}><ActivityIndicator size="large" color="#1565C0" /></View>;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Notifications</Text>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      <FlatList
        data={alerts}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={<Text style={styles.empty}>No notifications yet.</Text>}
        renderItem={({ item }) => {
          const icon = ICON_BY_TYPE[item.type] || ICON_BY_TYPE.arrival;
          return (
            <View style={styles.card}>
              <MaterialIcons name={icon.name} size={24} color={icon.color} />
              <View style={{ marginLeft: 15, flex: 1 }}>
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.desc}>{item.message}</Text>
              </View>
              <Text style={styles.time}>{formatTime(item.createdAt)}</Text>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4faff', padding: 20, paddingTop: 60 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f4faff' },
  header: { fontSize: 24, fontWeight: 'bold', marginBottom: 20, color: '#1565C0' },
  errorText: { color: 'red', marginBottom: 10 },
  empty: { textAlign: 'center', color: '#666', marginTop: 40 },
  card: { flexDirection: 'row', backgroundColor: 'white', padding: 15, borderRadius: 15, marginBottom: 10, alignItems: 'center' },
  title: { fontWeight: 'bold' },
  desc: { fontSize: 12, color: '#666' },
  time: { fontSize: 10, color: '#999' },
});
