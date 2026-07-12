import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { MaterialIcons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { getToday, markStopArrived } from '../../services/driverService';
import { connectSocket, joinBusRoom, sendLocationUpdate } from '../../services/socketService';

// Foreground location tracking only — driver keeps screen on during route.
const UPDATE_INTERVAL_MS = 4000;
const MIN_DISTANCE_METERS = 10;

export default function DriverMap() {
  const [data, setData] = useState(null);
  const [coords, setCoords] = useState(null);
  const [speed, setSpeed] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [marking, setMarking] = useState(false);
  const mapRef = useRef(null);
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

  // Re-center map on bus location
  const recenter = () => {
    if (coords && mapRef.current) {
      mapRef.current.animateToRegion(
        { ...coords, latitudeDelta: 0.01, longitudeDelta: 0.01 },
        400
      );
    }
  };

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
        <Text style={styles.loadingText}>Starting live tracking…</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centered}>
        <MaterialIcons name="location-off" size={48} color="#ccc" />
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  const nextStop = data?.stops?.find((s) => s.status !== 'arrived');
  const doneCount = data.stops.filter((s) => s.status === 'arrived').length;

  // Stops with valid coordinates for markers and polyline
  const stopsWithCoords = data.stops.filter(
    (s) => typeof s.lat === 'number' && typeof s.lng === 'number'
  );
  const polylineCoords = stopsWithCoords.map((s) => ({ latitude: s.lat, longitude: s.lng }));

  const initialRegion = coords
    ? { ...coords, latitudeDelta: 0.01, longitudeDelta: 0.01 }
    : stopsWithCoords.length > 0
      ? { latitude: stopsWithCoords[0].lat, longitude: stopsWithCoords[0].lng, latitudeDelta: 0.05, longitudeDelta: 0.05 }
      : { latitude: 17.4933, longitude: 78.3915, latitudeDelta: 0.01, longitudeDelta: 0.01 };

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={initialRegion}
        showsUserLocation={false}
        showsTraffic
      >
        {/* Polyline through all stop coordinates */}
        {polylineCoords.length > 1 && (
          <Polyline
            coordinates={polylineCoords}
            strokeColor="#1565C0"
            strokeWidth={3}
            lineDashPattern={[8, 4]}
          />
        )}

        {/* Stop markers */}
        {stopsWithCoords.map((stop, index) => {
          const isDone = stop.status === 'arrived';
          const isNext = nextStop?.id === stop.id;
          return (
            <Marker
              key={stop.id}
              coordinate={{ latitude: stop.lat, longitude: stop.lng }}
              title={stop.name}
              description={isDone ? 'Arrived' : isNext ? 'Next stop' : `Stop ${index + 1}`}
            >
              <View style={[
                styles.stopPin,
                isDone && styles.stopPinDone,
                isNext && styles.stopPinNext,
              ]}>
                {isDone
                  ? <MaterialIcons name="check" size={12} color="white" />
                  : <Text style={styles.stopPinText}>{index + 1}</Text>
                }
              </View>
            </Marker>
          );
        })}

        {/* Bus / driver marker */}
        {coords && (
          <Marker coordinate={coords} anchor={{ x: 0.5, y: 0.5 }}>
            <View style={styles.busMarker}>
              <MaterialIcons name="directions-bus" size={22} color="#37474F" />
            </View>
          </Marker>
        )}
      </MapView>

      {/* Stats overlay (top-right) */}
      <View style={styles.statsContainer}>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>SPEED</Text>
          <Text style={styles.statVal}>{Math.round((speed || 0) * 3.6)}</Text>
          <Text style={styles.statUnit}>km/h</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>STOPS</Text>
          <Text style={styles.statVal}>{doneCount}/{data.stops.length}</Text>
        </View>
      </View>

      {/* Recenter button */}
      <TouchableOpacity style={styles.recenterBtn} onPress={recenter}>
        <MaterialIcons name="my-location" size={22} color="#1565C0" />
      </TouchableOpacity>

      {/* Next stop bottom card */}
      {nextStop ? (
        <View style={styles.bottomCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.nextLabel}>NEXT STOP</Text>
            <Text style={styles.nextStop}>{nextStop.name}</Text>
          </View>
          <TouchableOpacity style={styles.arriveBtn} onPress={handleMarkArrived} disabled={marking}>
            {marking
              ? <ActivityIndicator color="#37474F" />
              : <Text style={styles.btnText}>Mark Arrived</Text>}
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.bottomCard}>
          <MaterialIcons name="check-circle" size={24} color="#43A047" />
          <Text style={[styles.nextStop, { marginLeft: 10, color: '#43A047' }]}>
            All stops completed!
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f4faff', padding: 24, gap: 12 },
  loadingText: { color: '#666', marginTop: 8 },
  errorText: { color: '#666', textAlign: 'center', marginTop: 12 },
  map: { flex: 1 },

  stopPin: {
    width: 26, height: 26, borderRadius: 13, backgroundColor: '#90A4AE',
    borderWidth: 2, borderColor: 'white', justifyContent: 'center', alignItems: 'center',
    elevation: 3,
  },
  stopPinDone: { backgroundColor: '#43A047' },
  stopPinNext: { backgroundColor: '#1565C0', width: 30, height: 30, borderRadius: 15 },
  stopPinText: { color: 'white', fontSize: 10, fontWeight: 'bold' },

  busMarker: {
    backgroundColor: '#FFB300', padding: 8, borderRadius: 12,
    borderWidth: 2, borderColor: 'white', elevation: 5,
  },

  statsContainer: { position: 'absolute', right: 16, top: 80, gap: 8 },
  statBox: {
    backgroundColor: 'white', paddingHorizontal: 10, paddingVertical: 8,
    borderRadius: 12, alignItems: 'center', elevation: 5, minWidth: 60,
  },
  statLabel: { fontSize: 8, color: '#888', fontWeight: 'bold', letterSpacing: 0.5 },
  statVal: { fontSize: 18, fontWeight: 'bold', color: '#1565C0' },
  statUnit: { fontSize: 9, color: '#888' },

  recenterBtn: {
    position: 'absolute', right: 16, bottom: 140,
    backgroundColor: 'white', padding: 12, borderRadius: 30, elevation: 5,
  },

  bottomCard: {
    position: 'absolute', bottom: 30, left: 16, right: 16,
    backgroundColor: 'white', padding: 18, borderRadius: 20,
    flexDirection: 'row', alignItems: 'center', elevation: 10,
  },
  nextLabel: { fontSize: 10, color: '#888', fontWeight: 'bold', letterSpacing: 0.5, marginBottom: 2 },
  nextStop: { fontSize: 18, fontWeight: 'bold', color: '#1a1a1a' },
  arriveBtn: {
    backgroundColor: '#FFB300', paddingHorizontal: 18, paddingVertical: 12,
    borderRadius: 50, minWidth: 120, alignItems: 'center',
  },
  btnText: { fontWeight: 'bold', color: '#37474F' },
});
