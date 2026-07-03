import React, { useEffect, useState, useRef } from 'react';
import { View, StyleSheet, Text, ActivityIndicator } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { MaterialIcons } from '@expo/vector-icons';
import { useChild } from '../../contexts/ChildContext';
import { getChildToday } from '../../services/parentService';
import { connectSocket, getSocket, watchBus } from '../../services/socketService';

export default function ParentMap() {
  const { selectedChild, loading: childrenLoading } = useChild();
  const [status, setStatus] = useState(null);
  const [liveCoords, setLiveCoords] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const handlerRef = useRef(null);

  useEffect(() => {
    if (!selectedChild) return;

    let mounted = true;

    (async () => {
      setLoading(true);
      setError('');
      try {
        const result = await getChildToday(selectedChild.id);
        if (!mounted) return;
        setStatus(result);

        if (result.bus.lastLocation) {
          setLiveCoords({
            latitude: result.bus.lastLocation.lat,
            longitude: result.bus.lastLocation.lng,
          });
        }

        if (result.activeTrip) {
          const socket = await connectSocket();
          watchBus(result.bus.id);

          const handleLocation = (payload) => {
            if (!mounted || payload.busId !== result.bus.id) return;
            setLiveCoords({ latitude: payload.lat, longitude: payload.lng });
          };
          socket.on('location:live', handleLocation);
          handlerRef.current = handleLocation;
        }
      } catch (err) {
        if (mounted) setError(err.response?.data?.error || 'Could not load bus location.');
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
      const socket = getSocket();
      if (socket && handlerRef.current) socket.off('location:live', handlerRef.current);
    };
  }, [selectedChild]);

  if (childrenLoading || loading) {
    return <View style={styles.centered}><ActivityIndicator size="large" color="#1565C0" /></View>;
  }

  if (error || !status) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{error || 'No data available.'}</Text>
      </View>
    );
  }

  const region = liveCoords
    ? { ...liveCoords, latitudeDelta: 0.01, longitudeDelta: 0.01 }
    : status.stop
    ? { latitude: status.stop.lat, longitude: status.stop.lng, latitudeDelta: 0.02, longitudeDelta: 0.02 }
    : { latitude: 17.4933, longitude: 78.3915, latitudeDelta: 0.05, longitudeDelta: 0.05 };

  return (
    <View style={styles.container}>
      <MapView provider={PROVIDER_GOOGLE} style={styles.map} region={region}>
        {liveCoords && (
          <Marker coordinate={liveCoords}>
            <View style={styles.bus}>
              <MaterialIcons name="directions-bus" size={20} color="white" />
            </View>
          </Marker>
        )}
        {status.stop && (
          <Marker
            coordinate={{ latitude: status.stop.lat, longitude: status.stop.lng }}
            pinColor="#1565C0"
          />
        )}
      </MapView>

      <View style={styles.overlay}>
        {!status.activeTrip ? (
          <Text style={styles.statusText}>No trip in progress</Text>
        ) : status.distanceToStopKm != null ? (
          <Text style={styles.statusText}>
            {status.bus.plateNumber}: {status.distanceToStopKm.toFixed(1)} km from{' '}
            {status.stop?.name || 'stop'}
          </Text>
        ) : (
          <Text style={styles.statusText}>Waiting for live location...</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f4faff', padding: 20 },
  errorText: { color: 'red', textAlign: 'center' },
  map: { flex: 1 },
  bus: { backgroundColor: '#FFB300', padding: 8, borderRadius: 10, borderWidth: 2, borderColor: 'white' },
  overlay: { position: 'absolute', bottom: 40, alignSelf: 'center', backgroundColor: 'white', padding: 15, borderRadius: 20, elevation: 5 },
  statusText: { fontWeight: '600' },
});
