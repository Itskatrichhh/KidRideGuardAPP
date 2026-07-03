import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

export default function AdminReports() {
  const data = [
    { day: 'Mon', val: '80%' }, { day: 'Tue', val: '85%' }, 
    { day: 'Wed', val: '75%' }, { day: 'Thu', val: '95%' }, { day: 'Fri', val: '40%' }
  ];

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>System Analytics</Text>
      
      <View style={styles.kpiRow}>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Avg Attendance</Text>
          <Text style={styles.kpiValue}>94.8%</Text>
        </View>
        <View style={[styles.kpiCard, { borderLeftColor: '#FFB300' }]}>
          <Text style={styles.kpiLabel}>Delay Count</Text>
          <Text style={styles.kpiValue}>4</Text>
        </View>
      </View>

      <View style={styles.chartCard}>
        <Text style={styles.chartTitle}>Weekly Ridership</Text>
        <View style={styles.chartContainer}>
          {data.map((item, i) => (
            <View key={i} style={styles.barColumn}>
              <View style={[styles.bar, { height: item.val, backgroundColor: item.day === 'Thu' ? '#FFB300' : '#1565C0' }]} />
              <Text style={styles.barLabel}>{item.day}</Text>
            </View>
          ))}
        </View>
      </View>

      <TouchableOpacity style={styles.exportBtn}>
        <MaterialIcons name="file-download" size={20} color="white" />
        <Text style={styles.exportText}>Export Monthly Report</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4faff', padding: 20, paddingTop: 50 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#1565C0', marginBottom: 20 },
  kpiRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  kpiCard: { backgroundColor: 'white', width: '48%', padding: 15, borderRadius: 15, borderLeftWidth: 5, borderLeftColor: '#1565C0', elevation: 2 },
  kpiLabel: { fontSize: 10, color: '#666' },
  kpiValue: { fontSize: 20, fontWeight: 'bold' },
  chartCard: { backgroundColor: 'white', padding: 20, borderRadius: 20, elevation: 3 },
  chartTitle: { fontWeight: 'bold', marginBottom: 20 },
  chartContainer: { height: 150, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around' },
  barColumn: { alignItems: 'center', width: '15%' },
  bar: { width: '100%', borderRadius: 5 },
  barLabel: { fontSize: 10, marginTop: 5, color: '#666' },
  exportBtn: { backgroundColor: '#1565C0', padding: 18, borderRadius: 50, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 30, gap: 10 },
  exportText: { color: 'white', fontWeight: 'bold' }
});