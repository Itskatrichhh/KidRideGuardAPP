import React from 'react';
import { View, StyleSheet, TouchableOpacity, Text } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { MaterialIcons } from '@expo/vector-icons';

export default function ParentMap() {
  return (
    <View style={styles.container}>
      <MapView provider={PROVIDER_GOOGLE} style={styles.map} initialRegion={{ latitude: 17.4933, longitude: 78.3915, latitudeDelta: 0.01, longitudeDelta: 0.01 }}>
        <Marker coordinate={{ latitude: 17.4933, longitude: 78.3915 }}><View style={styles.bus}><MaterialIcons name="directions-bus" size={20} color="white" /></View></Marker>
      </MapView>
      <View style={styles.overlay}><Text style={styles.status}>Bus #12: 2.4km away</Text></View>
    </View>
  );
}
const styles = StyleSheet.create({ 
  container: { flex: 1 }, map: { flex: 1 }, 
  bus: { backgroundColor: '#FFB300', padding: 8, borderRadius: 10, borderWidth: 2, borderColor: 'white' },
  overlay: { position: 'absolute', bottom: 40, alignSelf: 'center', backgroundColor: 'white', padding: 15, borderRadius: 20, elevation: 5 }
});