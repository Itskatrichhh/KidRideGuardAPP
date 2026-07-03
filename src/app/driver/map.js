import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { MaterialIcons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { getToday, markStopArrived } from '../../services/driverService';
import { connectSocket, joinBusRoom, sendLocationUpdate } from '../../services/socketService';

// Phone stays mounted and screen-on during the route (confirmed), so we use
// foreground location tracking only — no background service needed for v1.
// If that assumption ever changes (driver puts phone in pocket), this needs
// expo-location's background permissions + a foreground service, which is a
// separate, more involved setup.
const UPDATE_INTERVAL_MS = 4000;
const MIN_DISTANCE_METERS = 10;

export default function DriverMap() {
  const [data, setData] = useState(null);
  const [coords, setCoords] = useState(null);
  const [speed, setSpeed] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [marking, setMarking] = useState(false);
  const watchRef = useRef(null);

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setError('Location permission is required to broadcast your route.');
          setLoading(false);
          return;
        }

        const today = await getToday();
        if (!mounted) return;
        setData(today);

        await connectSocket();
        joinBusRoom(today.bus.id);

        watchRef.current = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            timeInterval: UPDATE_INTERVAL_MS,
            distanceInterval: MIN_DISTANCE_METERS,
          },
          (loc) => {
            const { latitude, longitude, speed: spd, heading } = loc.coords;
            setCoords({ latitude, longitude });
            setSpeed(spd || 0);
            sendLocationUpdate({ lat: latitude, lng: longitude, speed: spd || 0, heading: heading || 0 });
          }
        );

        setLoading(false);
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to start live tracking.');
        setLoading(false);
      }
    })();

    return () => {
      mounted = false;
      watchRef.current?.remove();
    };
  }, []);

  const nextStop = data?.stops?.find((s) => s.status !== 'arrived');

  const handleMarkArrived = async () => {
    if (!nextStop) return;
    setMarking(true);
    try {
      await markStopArrived(nextStop.id);
      const refreshed = await getToday();
      setData(refreshed);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to mark arrived.');
    } finally {
      setMarking(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#1565C0" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  const initialRegion = coords
    ? { ...coords, latitudeDelta: 0.01, longitudeDelta: 0.01 }
    : { latitude: 17.4933, longitude: 78.3915, latitudeDelta: 0.01, longitudeDelta: 0.01 };

  return (
    <View style={styles.container}>
      <MapView provider={PROVIDER_GOOGLE} style={styles.map} initialRegion={initialRegion}>
        {coords && (
          <Marker coordinate={coords}>
            <View style={styles.busMarker}>
              <MaterialIcons name="directions-bus" size={24} color="#37474F" />
            </View>
          </Marker>
        )}
      </MapView>

      <View style={styles.statsContainer}>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Speed</Text>
          <Text style={styles.statVal}>{Math.round((speed || 0) * 3.6)} km/h</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Stops</Text>
          <Text style={styles.statVal}>
            {data.stops.filter((s) => s.status === 'arrived').length}/{data.stops.length}
          </Text>
        </View>
      </View>

      {nextStop && (
        <View style={styles.bottomCard}>
          <Text style={styles.nextStop}>Next: {nextStop.name}</Text>
          <TouchableOpacity style={styles.arriveBtn} onPress={handleMarkArrived} disabled={marking}>
            {marking ? <ActivityIndicator color="#37474F" /> : <Text style={styles.btnText}>Mark Arrived</Text>}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f4faff', padding: 20 },
  errorText: { color: 'red', textAlign: 'center' },
  map: { flex: 1 },
  busMarker: { backgroundColor: '#FFB300', padding: 8, borderRadius: 10, borderWidth: 2, borderColor: 'white' },
  statsContainer: { position: 'absolute', right: 20, top: 100, gap: 10 },
  statBox: { backgroundColor: 'white', padding: 10, borderRadius: 12, alignItems: 'center', elevation: 5 },
  statLabel: { fontSize: 8, color: '#666', fontWeight: 'bold' },
  statVal: { fontSize: 16, fontWeight: 'bold', color: '#1565C0' },
  bottomCard: { position: 'absolute', bottom: 30, left: 20, right: 20, backgroundColor: 'white', padding: 20, borderRadius: 25, elevation: 10 },
  nextStop: { fontSize: 18, fontWeight: 'bold', marginBottom: 15 },
  arriveBtn: { backgroundColor: '#FFB300', padding: 15, borderRadius: 50, alignItems: 'center' },
  btnText: { fontWeight: 'bold', color: '#37474F' },
});
