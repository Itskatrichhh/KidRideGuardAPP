import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  ActivityIndicator, RefreshControl, Alert,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { getVehicleDetails } from '../../services/driverService';

const DOC_ITEMS = [
  { key: 'license', source: 'driver', label: "Driver's License", icon: 'badge' },
  { key: 'rc', source: 'vehicle', label: 'RC (Registration Certificate)', icon: 'description' },
  { key: 'pollution', source: 'vehicle', label: 'Pollution Certificate', icon: 'eco' },
  { key: 'insurance', source: 'vehicle', label: 'Insurance', icon: 'shield' },
];

export default function VehicleDetails() {
  const router = useRouter();
  const [bus, setBus] = useState(null);
  const [vehicleDocuments, setVehicleDocuments] = useState({});
  const [driverDocuments, setDriverDocuments] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [opening, setOpening] = useState(null);

  const load = useCallback(async () => {
    setError('');
    try {
      const data = await getVehicleDetails();
      setBus(data.bus || null);
      setVehicleDocuments(data.vehicleDocuments || {});
      setDriverDocuments(data.driverDocuments || {});
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load vehicle details.');
    }
  }, []);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const openDocument = async (item, doc) => {
    setOpening(item.key);
    try {
      await WebBrowser.openBrowserAsync(doc.url);
    } catch (err) {
      Alert.alert('Error', 'Could not open the document.');
    } finally {
      setOpening(null);
    }
  };

  if (loading) {
    return <View style={styles.centered}><ActivityIndicator size="large" color="#1565C0" /></View>;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <MaterialIcons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Vehicle Details</Text>
          <Text style={styles.headerSub}>{bus ? `${bus.routeName} · ${bus.plateNumber}` : 'Documents on file'}</Text>
        </View>
      </View>

      {error ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={load}>
            <Text style={{ color: 'white' }}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {DOC_ITEMS.map((item) => {
            const doc = (item.source === 'driver' ? driverDocuments : vehicleDocuments)[item.key];
            const isOpening = opening === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                style={[styles.docCard, !doc && styles.docCardMuted]}
                disabled={!doc || isOpening}
                onPress={() => openDocument(item, doc)}
                activeOpacity={0.75}
              >
                <View style={[styles.docIcon, !doc && styles.docIconMuted]}>
                  <MaterialIcons name={item.icon} size={22} color={doc ? '#1565C0' : '#aaa'} />
                </View>
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <Text style={[styles.docLabel, !doc && styles.docLabelMuted]}>{item.label}</Text>
                  <Text style={styles.docSub}>
                    {doc ? doc.fileName : 'Not uploaded yet — contact your admin'}
                  </Text>
                </View>
                {isOpening ? (
                  <ActivityIndicator size="small" color="#1565C0" />
                ) : doc ? (
                  <MaterialIcons name="open-in-new" size={20} color="#1565C0" />
                ) : null}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4faff' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30, gap: 12 },
  errorText: { color: 'red', textAlign: 'center' },
  retryBtn: { backgroundColor: '#1565C0', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20 },

  header: {
    backgroundColor: '#1565C0', paddingTop: 56, paddingBottom: 24,
    paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 14,
  },
  backBtn: { padding: 4 },
  headerTitle: { color: 'white', fontSize: 20, fontWeight: 'bold' },
  headerSub: { color: 'rgba(255,255,255,0.7)', fontSize: 12, marginTop: 2 },

  docCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: 'white',
    padding: 16, borderRadius: 16, marginBottom: 12, elevation: 2,
  },
  docCardMuted: { opacity: 0.6, elevation: 0 },
  docIcon: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: '#E3F2FD', justifyContent: 'center', alignItems: 'center',
  },
  docIconMuted: { backgroundColor: '#F5F5F5' },
  docLabel: { fontWeight: '700', fontSize: 14, color: '#1a1a1a' },
  docLabelMuted: { color: '#888' },
  docSub: { fontSize: 11, color: '#888', marginTop: 3 },
});
