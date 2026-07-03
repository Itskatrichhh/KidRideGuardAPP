import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Linking } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useChild } from '../../contexts/ChildContext';
import { getChildToday } from '../../services/parentService';
import { connectSocket, getSocket, watchBus, disconnectSocket } from '../../services/socketService';
import ChildSwitcher from '../../components/ChildSwitcher';

export default function ParentHome() {
  const { selectedChild, loading: childrenLoading, error: childrenError } = useChild();
  const [status, setStatus] = useState(null); // { student, bus, stop, activeTrip, distanceToStopKm }
  const [liveDistanceKm, setLiveDistanceKm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const socketListenerRef = useRef(null);

  const load = useCallback(async () => {
    if (!selectedChild) return;
    setError('');
    try {
      const result = await getChildToday(selectedChild.id);
      setStatus(result);
      setLiveDistanceKm(result.distanceToStopKm);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load live status.');
    }
  }, [selectedChild]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      await load();
      setLoading(false);
    })();
  }, [load]);

  // Subscribe to live location for this child's bus, if a trip is active.
  useEffect(() => {
    if (!status?.bus?.id || !status?.activeTrip) return;

    let mounted = true;

    (async () => {
      try {
        const socket = await connectSocket();
        watchBus(status.bus.id);

        const handleLocation = (payload) => {
          if (!mounted || payload.busId !== status.bus.id || !status.stop) return;
          // Recompute distance client-side from the live ping — avoids
          // waiting on a REST refresh for every GPS tick.
          const R = 6371;
          const dLat = ((status.stop.lat - payload.lat) * Math.PI) / 180;
          const dLng = ((status.stop.lng - payload.lng) * Math.PI) / 180;
          const a =
            Math.sin(dLat / 2) ** 2 +
            Math.cos((payload.lat * Math.PI) / 180) *
              Math.cos((status.stop.lat * Math.PI) / 180) *
              Math.sin(dLng / 2) ** 2;
          setLiveDistanceKm(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
        };

        const handleStopArrived = () => load();

        socket.on('location:live', handleLocation);
        socket.on('stop:arrived', handleStopArrived);
        socketListenerRef.current = { handleLocation, handleStopArrived };
      } catch {
        // Socket connection failed — live distance won't update, but REST data still shows.
      }
    })();

    return () => {
      mounted = false;
      const socket = getSocket();
      if (socket && socketListenerRef.current) {
        socket.off('location:live', socketListenerRef.current.handleLocation);
        socket.off('stop:arrived', socketListenerRef.current.handleStopArrived);
      }
    };
  }, [status?.bus?.id, status?.activeTrip, status?.stop, load]);

  useEffect(() => {
    return () => disconnectSocket();
  }, []);

  if (childrenLoading || loading) {
    return <View style={styles.centered}><ActivityIndicator size="large" color="#1565C0" /></View>;
  }

  if (childrenError) {
    return <View style={styles.centered}><Text style={styles.errorText}>{childrenError}</Text></View>;
  }

  if (!selectedChild) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>No children linked to your account yet. Contact your school admin.</Text>
      </View>
    );
  }

  if (error || !status) {
    return (
      <View style={styles.centered}>
        <ChildSwitcher />
        <Text style={styles.errorText}>{error || 'No status available.'}</Text>
      </View>
    );
  }

  const { student, bus, activeTrip } = status;

  return (
    <View style={styles.container}>
      <ChildSwitcher />

      <View style={styles.mapArea}>
        {activeTrip ? (
          <>
            <Text style={styles.mapLabel}>Bus is on the road</Text>
            <View style={styles.busMarker}>
              <MaterialIcons name="directions-bus" size={24} color="white" />
            </View>
          </>
        ) : (
          <Text style={styles.mapLabel}>No trip in progress right now</Text>
        )}
      </View>

      <View style={styles.card}>
        <View style={styles.header}>
          <View style={styles.avatarFallback}>
            <Text style={styles.avatarInitial}>{student.name[0]}</Text>
          </View>
          <View>
            <Text style={styles.childName}>{student.name}</Text>
            <Text style={styles.route}>
              {bus.routeName} {activeTrip ? '— Active' : '— Not running'}
            </Text>
          </View>
        </View>

        {activeTrip ? (
          <View style={styles.etaBox}>
            <Text style={styles.etaTitle}>
              {liveDistanceKm != null
                ? `${liveDistanceKm.toFixed(1)} km from stop`
                : 'Waiting for live location...'}
            </Text>
            <Text style={styles.etaSub}>
              {activeTrip.type === 'morning' ? 'Morning pickup in progress' : 'Afternoon drop-off in progress'}
            </Text>
          </View>
        ) : (
          <View style={styles.etaBox}>
            <Text style={styles.etaSub}>Check back when the driver starts the route.</Text>
          </View>
        )}

        <TouchableOpacity
          style={styles.callBtn}
          onPress={() => bus.driverPhone && Linking.openURL(`tel:+91${bus.driverPhone}`)}
        >
          <Text style={styles.callText}>Call Driver</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4faff' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f4faff', padding: 20 },
  errorText: { color: 'red', textAlign: 'center' },
  mapArea: { flex: 1, backgroundColor: '#bbdefb', justifyContent: 'center', alignItems: 'center' },
  mapLabel: { color: '#37474F', fontWeight: '600', marginBottom: 10 },
  busMarker: { backgroundColor: '#FFB300', padding: 10, borderRadius: 10 },
  card: { backgroundColor: 'white', padding: 25, borderTopLeftRadius: 30, borderTopRightRadius: 30, elevation: 10 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  avatarFallback: { width: 50, height: 50, borderRadius: 25, marginRight: 15, backgroundColor: '#42A5F5', justifyContent: 'center', alignItems: 'center' },
  avatarInitial: { color: 'white', fontWeight: 'bold', fontSize: 18 },
  childName: { fontSize: 20, fontWeight: 'bold' },
  route: { color: '#666' },
  etaBox: { backgroundColor: '#e3f2fd', padding: 15, borderRadius: 15, marginBottom: 20 },
  etaTitle: { fontSize: 18, fontWeight: 'bold', color: '#1565C0' },
  etaSub: { color: '#666', marginTop: 4 },
  callBtn: { backgroundColor: '#1565C0', padding: 15, borderRadius: 50, alignItems: 'center' },
  callText: { color: 'white', fontWeight: 'bold' },
});
