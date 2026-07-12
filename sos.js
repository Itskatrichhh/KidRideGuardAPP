import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Linking, ActivityIndicator } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import * as Animatable from 'react-native-animatable';
import * as Location from 'expo-location';
import { sendSos } from '../../services/driverService';

export default function SOSScreen() {
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const triggerSOS = async () => {
    setSending(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Location needed', 'Enable location so admin can see where you are.');
        setSending(false);
        return;
      }

      const loc = await Location.getCurrentPositionAsync({});
      await sendSos(loc.coords.latitude, loc.coords.longitude);

      setSent(true);
      Alert.alert('SOS Sent', 'Emergency services and school admin have been notified.');
    } catch (err) {
      Alert.alert(
        'SOS failed to send',
        'Could not reach the server. Call admin directly using the button below.'
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.banner}><Text style={styles.bannerText}>EMERGENCY MODE</Text></View>

      <View style={styles.infoCard}>
        <MaterialIcons name="my-location" size={24} color="red" />
        <Text style={styles.infoText}>{sent ? 'Location sent to admin' : 'Hold the button to alert admin'}</Text>
      </View>

      <View style={styles.center}>
        <Animatable.View animation="pulse" iterationCount="infinite" style={styles.pulseRing} />
        <TouchableOpacity
          style={styles.sosCircle}
          onLongPress={triggerSOS}
          delayLongPress={2000}
          disabled={sending}
        >
          {sending ? (
            <ActivityIndicator color="white" size="large" />
          ) : (
            <>
              <MaterialIcons name="sos" size={60} color="white" />
              <Text style={styles.holdText}>Hold 2s to Alert</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.callBtn} onPress={() => Linking.openURL('tel:+917022036867')}>
          <Text style={styles.callText}>Call Admin</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.callBtn, { backgroundColor: 'white', borderWidth: 2, borderColor: 'red' }]}
          onPress={() => Linking.openURL('tel:112')}
        >
          <Text style={{ color: 'red', fontWeight: 'bold' }}>Call 112</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'white', alignItems: 'center' },
  banner: { backgroundColor: '#E53935', width: '100%', padding: 40, alignItems: 'center' },
  bannerText: { color: 'white', fontWeight: 'bold', letterSpacing: 2 },
  infoCard: { flexDirection: 'row', backgroundColor: '#fff', padding: 20, margin: 20, borderRadius: 15, elevation: 5, alignItems: 'center', width: '90%' },
  infoText: { marginLeft: 10, color: 'red', fontWeight: 'bold' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  pulseRing: { position: 'absolute', width: 220, height: 220, borderRadius: 110, backgroundColor: 'rgba(229, 57, 53, 0.2)' },
  sosCircle: { width: 180, height: 180, borderRadius: 90, backgroundColor: '#E53935', justifyContent: 'center', alignItems: 'center', elevation: 10 },
  holdText: { color: 'white', fontSize: 10, marginTop: 10, fontWeight: 'bold' },
  footer: { width: '90%', gap: 10, marginBottom: 40 },
  callBtn: { backgroundColor: '#1565C0', padding: 18, borderRadius: 50, alignItems: 'center' },
  callText: { color: 'white', fontWeight: 'bold' },
});
