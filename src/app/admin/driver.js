import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  Modal, TextInput, Alert, ActivityIndicator, RefreshControl, ScrollView,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as WebBrowser from 'expo-web-browser';
import {
  getDrivers, addDriver, deleteDriver, getBuses,
  getDriverDocuments, uploadDriverDocument, deleteDriverDocument,
} from '../../services/adminService';

export default function DriverManagement() {
  const [drivers, setDrivers] = useState([]);
  const [buses, setBuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ phone: '', name: '', busId: null });

  // Document management
  const [docDriver, setDocDriver] = useState(null);
  const [docs, setDocs] = useState({});
  const [docsLoading, setDocsLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    try {
      const [driverData, busData] = await Promise.all([getDrivers(), getBuses()]);
      setDrivers(driverData.drivers || []);
      setBuses(busData.buses || []);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to load data.');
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

  const openModal = () => {
    if (buses.length === 0) {
      Alert.alert(
        'No Buses Found',
        'You must add at least one bus in the Fleet tab before adding drivers.',
        [{ text: 'OK' }]
      );
      return;
    }
    setForm({ phone: '', name: '', busId: null });
    setModalVisible(true);
  };

  const handleAdd = async () => {
    if (!form.name.trim()) {
      Alert.alert('Required', 'Name is required.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(form.phone)) {
      Alert.alert('Invalid', 'Enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (!form.busId) {
      Alert.alert('Required', 'Select a bus to assign this driver to.');
      return;
    }
    setSaving(true);
    try {
      await addDriver({ phone: form.phone.trim(), name: form.name.trim(), busId: form.busId });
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
      `Remove ${driver.name || driver.id} as a driver? Only the driver role is removed.`,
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

  const getBusLabel = (driverPhone) => {
    const bus = buses.find((b) => b.driverPhone === driverPhone);
    return bus ? `${bus.plateNumber} · ${bus.routeName}` : 'No bus assigned';
  };

  const openDocs = async (driver) => {
    setDocDriver(driver);
    setDocsLoading(true);
    try {
      const data = await getDriverDocuments(driver.id);
      setDocs(data.documents || {});
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to load documents.');
    } finally {
      setDocsLoading(false);
    }
  };

  const handleViewDoc = (doc) => {
    WebBrowser.openBrowserAsync(doc.url);
  };

  const handleUploadDoc = async (type) => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'image/jpeg', 'image/png'],
      copyToCacheDirectory: true,
    });
    if (result.canceled) return;

    const asset = result.assets[0];
    setUploading(true);
    try {
      await uploadDriverDocument(docDriver.id, type, {
        uri: asset.uri,
        name: asset.name,
        mimeType: asset.mimeType || 'application/octet-stream',
      });
      const data = await getDriverDocuments(docDriver.id);
      setDocs(data.documents || {});
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to upload document.');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteDoc = (type) => {
    Alert.alert('Remove Document', 'Remove this license document?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove', style: 'destructive',
        onPress: async () => {
          try {
            await deleteDriverDocument(docDriver.id, type);
            setDocs((d) => {
              const next = { ...d };
              delete next[type];
              return next;
            });
          } catch (err) {
            Alert.alert('Error', err.response?.data?.error || 'Failed to remove document.');
          }
        },
      },
    ]);
  };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color="#1565C0" /></View>;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Drivers</Text>
        <TouchableOpacity style={styles.addBtn} onPress={openModal}>
          <MaterialIcons name="person-add" size={22} color="white" />
        </TouchableOpacity>
      </View>

      {buses.length === 0 && (
        <View style={styles.warningBanner}>
          <MaterialIcons name="warning" size={18} color="#E65100" />
          <Text style={styles.warningText}>
            Add a bus in the Fleet tab first before adding drivers.
          </Text>
        </View>
      )}

      <FlatList
        data={drivers}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <MaterialIcons name="badge" size={40} color="#ccc" />
            <Text style={styles.emptyText}>No drivers yet.</Text>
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
              <Text style={styles.busTag}>{getBusLabel(item.id)}</Text>
            </View>
            <TouchableOpacity onPress={() => openDocs(item)} style={styles.docBtn}>
              <MaterialIcons name="description" size={22} color="#1565C0" />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleDelete(item)} style={styles.deleteBtn}>
              <MaterialIcons name="person-remove" size={22} color="#E53935" />
            </TouchableOpacity>
          </View>
        )}
      />

      {/* Documents modal */}
      <Modal visible={!!docDriver} transparent animationType="slide" onRequestClose={() => setDocDriver(null)}>
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>License</Text>
            {docDriver && <Text style={styles.hint}>{docDriver.name || docDriver.id}</Text>}

            {docsLoading ? (
              <ActivityIndicator size="small" color="#1565C0" style={{ marginVertical: 20 }} />
            ) : docs.license ? (
              <View style={styles.docRow}>
                <MaterialIcons name="badge" size={20} color="#1565C0" />
                <Text style={styles.docFileName} numberOfLines={1}>{docs.license.fileName}</Text>
              </View>
            ) : (
              <Text style={styles.hint}>No license uploaded yet.</Text>
            )}

            <View style={styles.modalBtns}>
              {docs.license && (
                <TouchableOpacity
                  style={[styles.modalBtn, { backgroundColor: '#eee' }]}
                  onPress={() => handleViewDoc(docs.license)}
                >
                  <Text>View</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: '#1565C0' }]}
                onPress={() => handleUploadDoc('license')}
                disabled={uploading}
              >
                {uploading
                  ? <ActivityIndicator color="white" />
                  : <Text style={{ color: 'white', fontWeight: 'bold' }}>{docs.license ? 'Replace' : 'Upload'}</Text>
                }
              </TouchableOpacity>
              {docs.license && (
                <TouchableOpacity
                  style={[styles.modalBtn, { backgroundColor: '#FFEBEE' }]}
                  onPress={() => handleDeleteDoc('license')}
                >
                  <MaterialIcons name="delete-outline" size={20} color="#E53935" />
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity style={styles.closeLink} onPress={() => setDocDriver(null)}>
              <Text style={{ color: '#1565C0', fontWeight: '600' }}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.overlay}>
          <ScrollView style={styles.modal} contentContainerStyle={{ paddingBottom: 40 }}>
            <Text style={styles.modalTitle}>Add Driver</Text>
            <Text style={styles.hint}>The driver logs in via OTP using this phone number.</Text>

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

            <Text style={styles.label}>Assign to Bus *</Text>
            {buses.map((bus) => (
              <TouchableOpacity
                key={bus.id}
                style={[styles.busOption, form.busId === bus.id && styles.busOptionSelected]}
                onPress={() => setForm((f) => ({ ...f, busId: bus.id }))}
              >
                <MaterialIcons
                  name="directions-bus"
                  size={20}
                  color={form.busId === bus.id ? '#1565C0' : '#999'}
                />
                <View style={{ marginLeft: 10, flex: 1 }}>
                  <Text style={[styles.busOptionText, form.busId === bus.id && { color: '#1565C0' }]}>
                    {bus.plateNumber}
                  </Text>
                  <Text style={styles.busOptionRoute}>{bus.routeName}</Text>
                </View>
                {form.busId === bus.id && (
                  <MaterialIcons name="check-circle" size={20} color="#1565C0" />
                )}
              </TouchableOpacity>
            ))}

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
          </ScrollView>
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
  warningBanner: { flexDirection: 'row', backgroundColor: '#FFF3E0', padding: 12, borderRadius: 10, marginBottom: 15, alignItems: 'center', gap: 8 },
  warningText: { color: '#E65100', fontSize: 13, flex: 1 },
  card: { flexDirection: 'row', backgroundColor: 'white', padding: 15, borderRadius: 15, marginBottom: 10, alignItems: 'center', elevation: 2 },
  avatar: { width: 45, height: 45, borderRadius: 22, backgroundColor: '#1565C0', justifyContent: 'center', alignItems: 'center' },
  avatarText: { color: 'white', fontWeight: 'bold', fontSize: 18 },
  name: { fontWeight: 'bold', fontSize: 15 },
  phone: { fontSize: 12, color: '#666', marginTop: 2 },
  busTag: { fontSize: 11, color: '#1565C0', marginTop: 3 },
  docBtn: { padding: 8 },
  deleteBtn: { padding: 8 },
  docRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: 16 },
  docFileName: { flex: 1, color: '#333' },
  closeLink: { alignItems: 'center', marginTop: 16 },
  emptyCard: { alignItems: 'center', padding: 40 },
  emptyText: { color: '#999', marginTop: 10, textAlign: 'center' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modal: { backgroundColor: 'white', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '90%' },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#1565C0', marginBottom: 4 },
  hint: { fontSize: 12, color: '#666', marginBottom: 10 },
  label: { fontWeight: '600', color: '#37474F', marginBottom: 8, marginTop: 16 },
  input: { backgroundColor: '#f4faff', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#ddd' },
  busOption: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#ddd', marginBottom: 8, backgroundColor: '#fafafa' },
  busOptionSelected: { borderColor: '#1565C0', backgroundColor: '#e3f2fd' },
  busOptionText: { fontWeight: '600', color: '#333' },
  busOptionRoute: { fontSize: 11, color: '#888', marginTop: 2 },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 24 },
  modalBtn: { flex: 1, padding: 14, borderRadius: 50, alignItems: 'center' },
});
