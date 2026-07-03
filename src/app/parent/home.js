import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

export default function ParentHome() {
  return (
    <View style={styles.container}>
      <View style={styles.mapArea}>
        <Text style={styles.mapLabel}>[ Live Map Feed ]</Text>
        <View style={styles.busMarker}><MaterialIcons name="directions-bus" size={24} color="white" /></View>
      </View>
      <View style={styles.card}>
        <View style={styles.header}>
            <Image source={{ uri: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB1sbEQOWj6jrOqooHif2uFqNPmhzTVKUGWS7-SqiBhB6Z7zkE0ROKb8BZhzvwIS2BXwxhoKzcw5bG2ohpFqJ9uFvcdxqS-0NKdWc7VM0BtpZS6V25wOU2fR1_ezRAXz5VxMNmJQLs3vC5FLHRt4U1bfbfDAWESPHd549Gu3383dOzPvl6GsP0Z_IrsLVabE5wuSr-RtippwTLpjnzv8nekcr3_iVhib5VkY2YdTuM1ccR1qw1ynmtCRfltCpn0Gg5SUolxwSnE18u8' }} style={styles.avatar} />
            <View><Text style={styles.childName}>Emma Smith</Text><Text style={styles.route}>Route 42 - Active</Text></View>
        </View>
        <View style={styles.etaBox}>
            <Text style={styles.etaTitle}>Arrives in 8 min</Text>
            <Text style={styles.etaSub}>Estimated: 3:15 PM</Text>
        </View>
        <TouchableOpacity style={styles.callBtn}><Text style={styles.callText}>Call Driver</Text></TouchableOpacity>
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f4faff' },
    mapArea: { flex: 1, backgroundColor: '#bbdefb', justifyContent: 'center', alignItems: 'center' },
    busMarker: { backgroundColor: '#FFB300', padding: 10, borderRadius: 10 },
    card: { backgroundColor: 'white', padding: 25, borderTopLeftRadius: 30, borderTopRightRadius: 30, elevation: 10 },
    header: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
    avatar: { width: 50, height: 50, borderRadius: 25, marginRight: 15 },
    childName: { fontSize: 20, fontWeight: 'bold' },
    etaBox: { backgroundColor: '#e3f2fd', padding: 15, borderRadius: 15, marginBottom: 20 },
    etaTitle: { fontSize: 18, fontWeight: 'bold', color: '#1565C0' },
    callBtn: { backgroundColor: '#1565C0', padding: 15, borderRadius: 50, alignItems: 'center' }, callText: { color: 'white', fontWeight: 'bold' }
});