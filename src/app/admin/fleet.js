import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  Modal, TextInput, Alert, ActivityIndicator, RefreshControl,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { getBuses, addBus, deleteBus } from '../../services/adminService';

export default function FleetManagement() {
  const [buses, setBuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ plateNumber: '', routeName: '', driverPhone: '' });

  const load = useCallback(async () => {
    try {
      const data = await getBuses();
      setBuses(data.buses || []);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to load buses.');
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

  const handleAdd = async () => {
    if (!form.plateNumber.trim() || !form.routeName.trim()) {
      Alert.alert('Required', 'Plate number and route name are required.');
      return;
    }
    setSaving(true);
    try {
      await addBus({
        plateNumber: form.plateNumber.trim(),
        routeName: form.routeName.trim(),
        driverPhone: form.driverPhone.trim() || null,
      });
      setForm({ plateNumber: '', routeName: '', driverPhone: '' });
      setModalVisible(false);
      await load();
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to add bus.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (bus) => {
    Alert.alert(
      'Remove Bus',
      `Remove Bus ${bus.plateNumber} (${bus.routeName})?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove', style: 'destructive',
          onPress: async () => {
            try {
              await deleteBus(bus.id);
              await load();
            } catch (err) {
              Alert.alert('Error', err.response?.data?.error || 'Failed to remove bus.');
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color="#1565C0" /></View>;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Fleet</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setModalVisible(true)}>
          <MaterialIcons name="add" size={24} color="white" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={buses}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <MaterialIcons name="directions-bus" size={40} color="#ccc" />
            <Text style={styles.emptyText}>No buses yet. Add one to get started.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.iconBox}>
              <MaterialIcons name="directions-bus" size={24} color="#1565C0" />
            </View>
            <View style={{ flex: 1, marginLeft: 15 }}>
              <Text style={styles.busId}>{item.plateNumber}</Text>
              <Text style={styles.route}>{item.routeName}</Text>
              <Text style={styles.driver}>
                {item.driverPhone ? `Driver: ${item.driverPhone}` : 'No driver assigned'}
              </Text>
            </View>
            <TouchableOpacity onPress={() => handleDelete(item)} style={styles.deleteBtn}>
              <MaterialIcons name="delete-outline" size={22} color="#E53935" />
            </TouchableOpacity>
          </View>
        )}
      />

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Add Bus</Text>

            <Text style={styles.label}>Plate Number *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. KA 01 AB 1234"
              value={form.plateNumber}
              onChangeText={(v) => setForm((f) => ({ ...f, plateNumber: v }))}
            />

            <Text style={styles.label}>Route Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Northside Express"
              value={form.routeName}
              onChangeText={(v) => setForm((f) => ({ ...f, routeName: v }))}
            />

            <Text style={styles.label}>Driver Phone (optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="10-digit number"
              keyboardType="number-pad"
              maxLength={10}
              value={form.driverPhone}
              onChangeText={(v) => setForm((f) => ({ ...f, driverPhone: v }))}
            />

            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: '#eee' }]}
                onPress={() => setModalVisible(false)}
              >
                <Text>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: '#1565C0' }]}
                onPress={handleAdd}
                disabled={saving}
              >
                {saving
                  ? <ActivityIndicator color="white" />
                  : <Text style={{ color: 'white', fontWeight: 'bold' }}>Add Bus</Text>
                }
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4faff', padding: 20 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#1565C0' },
  addBtn: { backgroundColor: '#1565C0', padding: 10, borderRadius: 15 },
  card: { backgroundColor: 'white', padding: 15, borderRadius: 15, flexDirection: 'row', alignItems: 'center', marginBottom: 10, elevation: 2 },
  iconBox: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#e3f2fd', justifyContent: 'center', alignItems: 'center' },
  busId: { fontSize: 16, fontWeight: 'bold' },
  route: { fontSize: 12, color: '#666' },
  driver: { fontSize: 12, color: '#1565C0', marginTop: 2 },
  deleteBtn: { padding: 8 },
  emptyCard: { alignItems: 'center', padding: 40 },
  emptyText: { color: '#999', marginTop: 10, textAlign: 'center' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modal: { backgroundColor: 'white', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#1565C0', marginBottom: 16 },
  label: { fontWeight: '600', color: '#37474F', marginBottom: 4, marginTop: 12 },
  input: { backgroundColor: '#f4faff', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#ddd' },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 24 },
  modalBtn: { flex: 1, padding: 14, borderRadius: 50, alignItems: 'center' },
});
