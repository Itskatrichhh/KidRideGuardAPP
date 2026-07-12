import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  ActivityIndicator, RefreshControl, Alert,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import {
  getToday, markStopArrived,
  startTrip, endTrip, getCurrentTrip,
} from '../../services/driverService';

export default function DriverHome() {
  const [data, setData] = useState(null);         // { bus, stops }
  const [trip, setTrip] = useState(null);          // current trip doc or null
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [markingId, setMarkingId] = useState(null);
  const [tripLoading, setTripLoading] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      const [routeData, tripData] = await Promise.all([getToday(), getCurrentTrip()]);
      setData(routeData);
      setTrip(tripData.trip);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load route.');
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

  const handleStartTrip = async () => {
    setTripLoading(true);
    try {
      await startTrip();
      await load();
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to start trip.';
      // If a trip is already active (409), just reload to sync state
      if (err.response?.status === 409) {
        await load();
      } else {
        Alert.alert('Error', msg);
      }
    } finally {
      setTripLoading(false);
    }
  };

  const handleEndTrip = () => {
    Alert.alert(
      'End Trip',
      'Mark this trip as completed?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'End Trip', style: 'destructive',
          onPress: async () => {
            setTripLoading(true);
            try {
              await endTrip();
              await load();
            } catch (err) {
              Alert.alert('Error', err.response?.data?.error || 'Failed to end trip.');
            } finally {
              setTripLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleMarkArrived = async (stopId) => {
    setMarkingId(stopId);
    try {
      await markStopArrived(stopId);
      await load();
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to mark arrived.');
    } finally {
      setMarkingId(null);
    }
  };

  if (loading) {
    return <View style={styles.centered}><ActivityIndicator size="large" color="#1565C0" /></View>;
  }

  if (error && !data) {
    return (
      <View style={styles.centered}>
        <MaterialIcons name="directions-bus-filled" size={48} color="#ccc" />
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={load}>
          <Text style={{ color: 'white' }}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const { bus, stops } = data;
  const nextStop = trip?.status === 'active' ? stops.find((s) => s.status !== 'arrived') : null;
  const allDone = stops.length > 0 && stops.every((s) => s.status === 'arrived');
  const tripActive = trip?.status === 'active';

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.routeLabel}>TODAY'S ROUTE</Text>
          <Text style={styles.routeName}>{bus.routeName}</Text>
        </View>
        <View style={styles.plateBadge}>
          <MaterialIcons name="directions-bus" size={14} color="#37474F" />
          <Text style={styles.plateText}>{bus.plateNumber}</Text>
        </View>
      </View>

      {/* Trip Status Bar */}
      <View style={styles.tripBar}>
        {!trip ? (
          <>
            <View style={styles.tripStatusDot} />
            <Text style={styles.tripStatusText}>No trip started today</Text>
            <TouchableOpacity style={styles.startBtn} onPress={handleStartTrip} disabled={tripLoading}>
              {tripLoading
                ? <ActivityIndicator size="small" color="white" />
                : <Text style={styles.startBtnText}>Start Trip</Text>}
            </TouchableOpacity>
          </>
        ) : tripActive ? (
          <>
            <View style={[styles.tripStatusDot, { backgroundColor: '#43A047' }]} />
            <Text style={[styles.tripStatusText, { color: '#43A047', fontWeight: '700' }]}>
              Trip Active
            </Text>
            <Text style={styles.stopProgress}>
              {stops.filter((s) => s.status === 'arrived').length}/{stops.length} stops
            </Text>
          </>
        ) : (
          <>
            <View style={[styles.tripStatusDot, { backgroundColor: '#9E9E9E' }]} />
            <Text style={[styles.tripStatusText, { color: '#9E9E9E' }]}>Trip Completed</Text>
          </>
        )}
      </View>

      {/* Stop Timeline */}
      <View style={styles.timelineContainer}>
        <Text style={styles.sectionTitle}>
          <MaterialIcons name="alt-route" size={16} color="#1565C0" /> Route Stops
        </Text>

        {stops.length === 0 && (
          <View style={styles.emptyStops}>
            <Text style={styles.emptyText}>No stops added for this route yet.</Text>
          </View>
        )}

        {stops.map((stop, index) => {
          const isNext = nextStop?.id === stop.id;
          const isDone = stop.status === 'arrived';
          const isLast = index === stops.length - 1;

          return (
            <View key={stop.id} style={styles.stopRow}>
              {/* Left column: line + circle */}
              <View style={styles.stopLineCol}>
                <View style={[
                  styles.stopCircle,
                  isDone && styles.circleGreen,
                  isNext && styles.circleBlue,
                  !isDone && !isNext && styles.circleGray,
                ]}>
                  {isDone
                    ? <MaterialIcons name="check" size={14} color="white" />
                    : isNext
                      ? <MaterialIcons name="navigation" size={14} color="white" />
                      : <Text style={styles.stopIndex}>{index + 1}</Text>
                  }
                </View>
                {!isLast && (
                  <View style={[styles.stopLine, isDone && styles.lineGreen]} />
                )}
              </View>

              {/* Right column: stop info + action */}
              <View style={[styles.stopContent, isNext && styles.stopContentActive, isLast && { marginBottom: 0 }]}>
                <Text style={[styles.stopName, isDone && styles.stopNameDone, isNext && styles.stopNameNext]}>
                  {stop.name}
                </Text>

                {isDone && (
                  <Text style={styles.arrivedLabel}>Arrived</Text>
                )}

                {isNext && (
                  <TouchableOpacity
                    style={styles.markBtn}
                    onPress={() => handleMarkArrived(stop.id)}
                    disabled={markingId === stop.id}
                  >
                    {markingId === stop.id
                      ? <ActivityIndicator size="small" color="#37474F" />
                      : (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <MaterialIcons name="location-on" size={16} color="#37474F" />
                          <Text style={styles.markBtnText}>Mark Arrived</Text>
                        </View>
                      )
                    }
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        })}
      </View>

      {/* End Trip Button */}
      {tripActive && (
        <TouchableOpacity
          style={[styles.endTripBtn, !allDone && styles.endTripBtnMuted]}
          onPress={handleEndTrip}
          disabled={tripLoading}
        >
          {tripLoading
            ? <ActivityIndicator color="white" />
            : (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <MaterialIcons name="flag" size={20} color="white" />
                <Text style={styles.endTripText}>
                  {allDone ? 'End Trip' : 'End Trip Early'}
                </Text>
              </View>
            )
          }
        </TouchableOpacity>
      )}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4faff' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f4faff', padding: 30 },
  errorText: { color: '#666', textAlign: 'center', marginVertical: 15, fontSize: 15 },
  retryBtn: { backgroundColor: '#1565C0', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 20 },

  header: {
    backgroundColor: '#1565C0', paddingTop: 60, paddingBottom: 28,
    paddingHorizontal: 24, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end',
  },
  routeLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 11, fontWeight: '700', letterSpacing: 1, marginBottom: 4 },
  routeName: { color: 'white', fontSize: 22, fontWeight: 'bold' },
  plateBadge: {
    backgroundColor: '#FFB300', paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: 10, flexDirection: 'row', alignItems: 'center', gap: 5,
  },
  plateText: { fontWeight: 'bold', color: '#37474F', fontSize: 13 },

  tripBar: {
    backgroundColor: 'white', marginHorizontal: 16, marginTop: -1,
    borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center',
    elevation: 4, gap: 10,
  },
  tripStatusDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#FFB300' },
  tripStatusText: { flex: 1, fontSize: 14, color: '#555' },
  stopProgress: { fontSize: 13, color: '#1565C0', fontWeight: '700' },
  startBtn: {
    backgroundColor: '#1565C0', paddingHorizontal: 16, paddingVertical: 8,
    borderRadius: 20,
  },
  startBtnText: { color: 'white', fontWeight: 'bold', fontSize: 13 },

  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#1565C0', marginBottom: 16 },
  timelineContainer: { padding: 20, paddingTop: 24 },
  emptyStops: { alignItems: 'center', padding: 30 },
  emptyText: { color: '#aaa', textAlign: 'center' },

  stopRow: { flexDirection: 'row', marginBottom: 0 },
  stopLineCol: { width: 36, alignItems: 'center' },
  stopCircle: {
    width: 30, height: 30, borderRadius: 15,
    justifyContent: 'center', alignItems: 'center', zIndex: 1,
  },
  circleGreen: { backgroundColor: '#43A047' },
  circleBlue: { backgroundColor: '#1565C0' },
  circleGray: { backgroundColor: '#CFD8DC', borderWidth: 2, borderColor: '#B0BEC5' },
  stopIndex: { fontSize: 12, fontWeight: 'bold', color: '#78909C' },
  stopLine: { flex: 1, width: 2, backgroundColor: '#CFD8DC', marginVertical: 2 },
  lineGreen: { backgroundColor: '#43A047' },

  stopContent: {
    flex: 1, marginLeft: 12, paddingBottom: 20,
    borderBottomWidth: 1, borderBottomColor: '#EEF2F5', marginBottom: 0,
  },
  stopContentActive: {
    backgroundColor: '#E3F2FD', borderRadius: 12,
    padding: 12, marginLeft: 12, marginBottom: 4, borderBottomWidth: 0,
  },
  stopName: { fontSize: 15, color: '#37474F', fontWeight: '600', marginTop: 5 },
  stopNameDone: { color: '#9E9E9E', textDecorationLine: 'line-through' },
  stopNameNext: { color: '#1565C0', textDecorationLine: 'none' },
  arrivedLabel: { fontSize: 11, color: '#43A047', fontWeight: '700', marginTop: 2 },

  markBtn: {
    marginTop: 10, backgroundColor: '#FFB300', paddingHorizontal: 16,
    paddingVertical: 10, borderRadius: 20, alignSelf: 'flex-start',
  },
  markBtnText: { fontWeight: 'bold', color: '#37474F', fontSize: 13 },

  endTripBtn: {
    backgroundColor: '#E53935', marginHorizontal: 20, padding: 16,
    borderRadius: 50, alignItems: 'center',
  },
  endTripBtnMuted: { backgroundColor: '#EF9A9A' },
  endTripText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
});
