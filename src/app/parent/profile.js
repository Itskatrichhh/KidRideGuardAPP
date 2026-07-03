import React from 'react';
import { View, Text, Image, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Stack } from 'expo-router';

export default function ChildProfile() {
  return (
    <ScrollView style={styles.container}>
      <Stack.Screen options={{ title: 'Emma Smith', headerStyle: { backgroundColor: '#1565C0' }, headerTintColor: '#fff' }} />
      <View style={styles.header}>
        <Image source={{ uri: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB1sbEQOWj6jrOqooHif2uFqNPmhzTVKUGWS7-SqiBhB6Z7zkE0ROKb8BZhzvwIS2BXwxhoKzcw5bG2ohpFqJ9uFvcdxqS-0NKdWc7VM0BtpZS6V25wOU2fR1_ezRAXz5VxMNmJQLs3vC5FLHRt4U1bfbfDAWESPHd549Gu3383dOzPvl6GsP0Z_IrsLVabE5wuSr-RtippwTLpjnzv8nekcr3_iVhib5VkY2YdTuM1ccR1qw1ynmtCRfltCpn0Gg5SUolxwSnE18u8' }} style={styles.avatar} />
        <View style={styles.idBadge}><Text style={styles.idText}>KRG-7721</Text></View>
        <Text style={styles.name}>Emma Smith</Text>
        <Text style={styles.grade}>4th Grade • Lincoln Elementary</Text>
      </View>

      <View style={styles.section}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}><MaterialIcons name="route" size={16} /> Route Info</Text>
          <Text style={styles.cardLabel}>Morning Route</Text>
          <Text style={styles.cardValue}>Route 42 - Northside</Text>
          <View style={styles.divider} />
          <Text style={styles.cardLabel}>Driver</Text>
          <Text style={styles.cardValue}>Michael Johnson</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}><MaterialIcons name="pin-drop" size={16} /> Designated Stops</Text>
          <Text style={styles.cardLabel}>Pickup • 7:45 AM</Text>
          <Text style={styles.cardValue}>Oak St & 5th Ave</Text>
          <Text style={styles.cardLabel}>Dropoff • 8:15 AM</Text>
          <Text style={styles.cardValue}>Lincoln Elementary</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4faff' },
  header: { backgroundColor: '#1565C0', alignItems: 'center', paddingBottom: 40, borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
  avatar: { width: 120, height: 120, borderRadius: 60, borderWidth: 4, borderColor: 'white', marginTop: 20 },
  idBadge: { backgroundColor: '#FFB300', paddingHorizontal: 15, paddingVertical: 5, borderRadius: 15, marginTop: -15, elevation: 5 },
  idText: { fontWeight: 'bold', fontSize: 12 },
  name: { color: 'white', fontSize: 24, fontWeight: 'bold', marginTop: 10 },
  grade: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },
  section: { padding: 20 },
  card: { backgroundColor: 'white', padding: 20, borderRadius: 20, marginBottom: 15, elevation: 3 },
  cardTitle: { color: '#1565C0', fontWeight: 'bold', marginBottom: 10 },
  cardLabel: { fontSize: 10, color: '#666', marginTop: 10 },
  cardValue: { fontSize: 16, fontWeight: 'bold' },
  divider: { height: 1, backgroundColor: '#eee', marginVertical: 10 }
});