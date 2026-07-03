import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  Modal, TextInput, Alert, ActivityIndicator, RefreshControl,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { getDrivers, addDriver, deleteDriver } from '../../services/adminService';

export default function DriverManagement() {
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ phone: '', name: '' });

  const load = useCallback(async () => {
    try {
      const data = await getDrivers();
      setDrivers(data.drivers || []);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to load drivers.');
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
    if (!/^[6-9]\d{9}$/.test(form.phone)) {
      Alert.alert('Invalid', 'Enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (!form.name.trim()) {
      Alert.alert('Required', 'Name is required.');
      return;
    }
    setSaving(true);
    try {
      await addDriver({ phone: form.phone.trim(), name: form.name.trim() });
      setForm({ phone: '', name: '' });
      setModalVisible(false);
      await load();
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to provision driver.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (driver) => {
    Alert.alert(
      'Remove Driver',
      `Remove ${driver.name || driver.id} as a driver? Their account is not deleted — only the driver role is removed.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove', style: 'destructive',
          onPress: async () => {
            try {
              await deleteDriver(driver.id);
              await load();
            } catch (err) {
              Alert.alert('Error', err.response?.data?.error || 'Failed to remove driver.');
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
        <Text style={styles.title}>Drivers</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setModalVisible(true)}>
          <MaterialIcons name="person-add" size={22} color="white" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={drivers}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <MaterialIcons name="badge" size={40} color="#ccc" />
            <Text style={styles.emptyText}>No drivers yet. Add a driver to assign buses.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{(item.name || item.id)[0].toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 15 }}>
              <Text style={styles.name}>{item.name || 'Unnamed'}</Text>
              <Text style={styles.phone}>{item.id}</Text>
            </View>
            <TouchableOpacity onPress={() => handleDelete(item)} style={styles.deleteBtn}>
              <MaterialIcons name="person-remove" size={22} color="#E53935" />
            </TouchableOpacity>
          </View>
        )}
      />

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Add Driver</Text>
            <Text style={styles.hint}>
              This will add 'driver' role to the phone number in your school. The person logs in via OTP.
            </Text>

            <Text style={styles.label}>Full Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Ravi Kumar"
              value={form.name}
              onChangeText={(v) => setForm((f) => ({ ...f, name: v }))}
            />

            <Text style={styles.label}>Phone Number *</Text>
            <TextInput
              style={styles.input}
              placeholder="10-digit number"
              keyboardType="number-pad"
              maxLength={10}
              value={form.phone}
              onChangeText={(v) => setForm((f) => ({ ...f, phone: v }))}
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
                  : <Text style={{ color: 'white', fontWeight: 'bold' }}>Add Driver</Text>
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
  card: { flexDirection: 'row', backgroundColor: 'white', padding: 15, borderRadius: 15, marginBottom: 10, alignItems: 'center', elevation: 2 },
  avatar: { width: 45, height: 45, borderRadius: 22, backgroundColor: '#1565C0', justifyContent: 'center', alignItems: 'center' },
  avatarText: { color: 'white', fontWeight: 'bold', fontSize: 18 },
  name: { fontWeight: 'bold', fontSize: 15 },
  phone: { fontSize: 12, color: '#666', marginTop: 2 },
  deleteBtn: { padding: 8 },
  emptyCard: { alignItems: 'center', padding: 40 },
  emptyText: { color: '#999', marginTop: 10, textAlign: 'center' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modal: { backgroundColor: 'white', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#1565C0', marginBottom: 6 },
  hint: { fontSize: 12, color: '#666', marginBottom: 10 },
  label: { fontWeight: '600', color: '#37474F', marginBottom: 4, marginTop: 12 },
  input: { backgroundColor: '#f4faff', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#ddd' },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 24 },
  modalBtn: { flex: 1, padding: 14, borderRadius: 50, alignItems: 'center' },
});
