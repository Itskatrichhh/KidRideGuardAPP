import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Stack } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';

export default function SchoolDetail() {
  return (
    <ScrollView style={styles.container}>
      <Stack.Screen options={{ title: 'School Details' }} />
      <View style={styles.header}>
        <Text style={styles.schoolName}>Lincoln Elementary</Text>
        <View style={styles.badge}><Text>SCH-0842-LIN</Text></View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBox}><Text style={styles.statNum}>12</Text><Text>Buses</Text></View>
        <View style={styles.statBox}><Text style={styles.statNum}>450</Text><Text>Students</Text></View>
        <View style={styles.statBox}><Text style={styles.statNum}>15</Text><Text>Drivers</Text></View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Primary Contact</Text>
        <Text style={styles.cardVal}>Jane Doe (Principal)</Text>
        <Text style={styles.cardSub}>jdoe@sps186.org</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4faff' },
  header: { backgroundColor: '#1565C0', padding: 30, paddingTop: 40, alignItems: 'center' },
  schoolName: { color: 'white', fontSize: 22, fontWeight: 'bold' },
  badge: { backgroundColor: '#FFB300', padding: 5, borderRadius: 10, marginTop: 10 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-around', margin: 20 },
  statBox: { backgroundColor: 'white', padding: 20, borderRadius: 15, alignItems: 'center', width: '30%', elevation: 2 },
  statNum: { fontSize: 20, fontWeight: 'bold', color: '#1565C0' },
  card: { backgroundColor: 'white', margin: 20, padding: 20, borderRadius: 15 },
  cardTitle: { color: '#666', fontSize: 12, fontWeight: 'bold' },
  cardVal: { fontSize: 18, fontWeight: 'bold', marginTop: 5 },
  cardSub: { color: '#1565C0', fontSize: 14 }
});