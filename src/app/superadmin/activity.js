import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, FlatList, StyleSheet, ActivityIndicator,
  Alert, RefreshControl,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { getActivity } from '../../services/superadminService';

const EVENT_META = {
  sos: { icon: 'warning', color: '#E53935' },
  school: { icon: 'school', color: '#1565C0' },
};

function timeAgo(timestamp) {
  if (!timestamp) return '';
  const ms = typeof timestamp === 'object' && timestamp._seconds
    ? timestamp._seconds * 1000
    : Date.parse(timestamp);
  if (!ms) return '';
  const diff = Date.now() - ms;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function ActivityLog() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await getActivity();
      setLogs(data.logs || []);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to load activity.');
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
    return <View style={styles.center}><ActivityIndicator size="large" color="#1565C0" /></View>;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>System Activity</Text>
      <FlatList
        data={logs}
        keyExtractor={(item) => item.id + item.type}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <MaterialIcons name="timeline" size={40} color="#ccc" />
            <Text style={styles.emptyText}>No activity yet.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const meta = EVENT_META[item.type] || { icon: 'info', color: '#666' };
          return (
            <View style={styles.row}>
              <View style={[styles.iconBubble, { backgroundColor: meta.color + '20' }]}>
                <MaterialIcons name={meta.icon} size={18} color={meta.color} />
              </View>
              <View style={{ flex: 1, marginLeft: 15 }}>
                <Text style={styles.action}>{item.action}</Text>
                <Text style={styles.target}>{item.target}</Text>
              </View>
              <Text style={styles.time}>{timeAgo(item.time)}</Text>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4faff', padding: 25, paddingTop: 60 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20 },
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, backgroundColor: 'white', padding: 15, borderRadius: 15 },
  iconBubble: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  action: { fontWeight: 'bold', fontSize: 14 },
  target: { fontSize: 12, color: '#666', marginTop: 2 },
  time: { fontSize: 10, color: '#999' },
  emptyCard: { alignItems: 'center', padding: 40 },
  emptyText: { color: '#999', marginTop: 10 },
});
