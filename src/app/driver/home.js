import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { getToday, markStopArrived } from '../../services/driverService';

export default function DriverHome() {
  const [data, setData] = useState(null); // { bus, stops }
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [markingId, setMarkingId] = useState(null);

  const load = useCallback(async () => {
    setError('');
    try {
      const result = await getToday();
      setData(result);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load today\u2019s route.');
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

  const handleMarkArrived = async (stopId) => {
    setMarkingId(stopId);
    try {
      await markStopArrived(stopId);
      await load(); // refresh stop statuses
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to mark arrived.');
    } finally {
      setMarkingId(null);
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#1565C0" />
      </View>
    );
  }

  if (error && !data) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={load}>
          <Text style={{ color: 'white' }}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const { bus, stops } = data;
  const nextStop = stops.find((s) => s.status !== 'arrived');

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.blueHeader}>
        <Text style={styles.headerText}>Today's Route: {bus.routeName}</Text>
        <View style={styles.badge}><Text>{bus.plateNumber}</Text></View>
      </View>

      {stops.map((stop) => {
        const isNext = nextStop?.id === stop.id;
        const isDone = stop.status === 'arrived';
        return (
          <View key={stop.id} style={[styles.stopCard, isNext && styles.activeStop]}>
            {isDone ? (
              <>
                <MaterialIcons name="check-circle" size={24} color="green" />
                <Text style={styles.stopName}>{stop.name} (Done)</Text>
              </>
            ) : isNext ? (
              <>
                <Text style={styles.activeText}>NEXT: {stop.name}</Text>
                <TouchableOpacity
                  style={styles.arrivedBtn}
                  onPress={() => handleMarkArrived(stop.id)}
                  disabled={markingId === stop.id}
                >
                  {markingId === stop.id ? (
                    <ActivityIndicator color="white" size="small" />
                  ) : (
                    <Text style={{ color: 'white' }}>Mark Arrived</Text>
                  )}
                </TouchableOpacity>
              </>
            ) : (
              <Text style={styles.stopName}>{stop.name}</Text>
            )}
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4faff' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f4faff', padding: 20 },
  errorText: { color: 'red', textAlign: 'center', marginBottom: 15 },
  retryBtn: { backgroundColor: '#1565C0', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
  blueHeader: { backgroundColor: '#1565C0', padding: 40, paddingTop: 60 },
  headerText: { color: 'white', fontSize: 22, fontWeight: 'bold' },
  badge: { backgroundColor: '#FFB300', width: 100, padding: 5, borderRadius: 10, marginTop: 10, alignItems: 'center' },
  stopCard: { backgroundColor: 'white', margin: 15, padding: 20, borderRadius: 15, flexDirection: 'row', alignItems: 'center', elevation: 2 },
  activeStop: { borderColor: '#1565C0', borderWidth: 2 },
  activeText: { fontWeight: 'bold', flex: 1 },
  stopName: { marginLeft: 10 },
  arrivedBtn: { backgroundColor: '#1565C0', padding: 10, borderRadius: 10, minWidth: 100, alignItems: 'center' },
});
