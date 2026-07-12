import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  View, Text, FlatList, TextInput, StyleSheet,
  ActivityIndicator, TouchableOpacity, Alert, RefreshControl,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { getRoster, getCurrentTrip, markAttendance } from '../../services/driverService';

export default function StudentRoster() {
  const [students, setStudents] = useState([]);
  const [trip, setTrip] = useState(null);
  // attendance: { [studentId]: 'present' | 'absent' }
  const [attendance, setAttendance] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  // marking: { [studentId]: 'present' | 'absent' | null } — which is being saved
  const [marking, setMarking] = useState({});

  const load = useCallback(async () => {
    setError('');
    try {
      const [rosterData, tripData] = await Promise.all([getRoster(), getCurrentTrip()]);
      setStudents(rosterData.students || []);
      setTrip(tripData.trip);
      // Build attendance map from trip sub-collection
      const map = {};
      (tripData.attendance || []).forEach((a) => {
        map[a.studentId] = a.status;
      });
      setAttendance(map);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load roster.');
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

  const handleMark = async (studentId, status) => {
    if (!trip || trip.status !== 'active') {
      Alert.alert('No Active Trip', 'Start a trip from the Route tab before marking attendance.');
      return;
    }
    setMarking((m) => ({ ...m, [studentId]: status }));
    try {
      await markAttendance(studentId, status);
      setAttendance((a) => ({ ...a, [studentId]: status }));
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to mark attendance.');
    } finally {
      setMarking((m) => ({ ...m, [studentId]: null }));
    }
  };

  const filtered = useMemo(() => {
    if (!search.trim()) return students;
    const q = search.toLowerCase();
    return students.filter((s) => s.name.toLowerCase().includes(q));
  }, [students, search]);

  const presentCount = Object.values(attendance).filter((v) => v === 'present').length;
  const absentCount = Object.values(attendance).filter((v) => v === 'absent').length;
  const tripActive = trip?.status === 'active';

  if (loading) {
    return <View style={styles.centered}><ActivityIndicator size="large" color="#1565C0" /></View>;
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>
            Students{' '}
            <Text style={styles.count}>{students.length}</Text>
          </Text>

          {/* Trip status */}
          {!trip ? (
            <View style={styles.tripNotice}>
              <MaterialIcons name="info" size={13} color="#E65100" />
              <Text style={styles.tripNoticeText}>Start a trip from Route tab to mark attendance</Text>
            </View>
          ) : (
            <View style={styles.attendanceSummary}>
              <View style={[styles.summaryPill, { backgroundColor: '#E8F5E9' }]}>
                <MaterialIcons name="check-circle" size={13} color="#43A047" />
                <Text style={[styles.summaryText, { color: '#43A047' }]}>{presentCount} present</Text>
              </View>
              <View style={[styles.summaryPill, { backgroundColor: '#FFEBEE' }]}>
                <MaterialIcons name="cancel" size={13} color="#E53935" />
                <Text style={[styles.summaryText, { color: '#E53935' }]}>{absentCount} absent</Text>
              </View>
              <View style={[styles.summaryPill, { backgroundColor: '#FFF8E1' }]}>
                <MaterialIcons name="help" size={13} color="#F9A825" />
                <Text style={[styles.summaryText, { color: '#F9A825' }]}>
                  {students.length - presentCount - absentCount} unmarked
                </Text>
              </View>
            </View>
          )}
        </View>

        <TextInput
          placeholder="Search student..."
          style={styles.search}
          value={search}
          onChangeText={setSearch}
          placeholderTextColor="#aaa"
        />
      </View>

      {error ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={load}>
            <Text style={{ color: 'white' }}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          contentContainerStyle={{ padding: 12 }}
          ListEmptyComponent={
            <View style={styles.centered}>
              <MaterialIcons name="people" size={40} color="#ddd" />
              <Text style={styles.emptyText}>No students on this bus yet.</Text>
            </View>
          }
          renderItem={({ item }) => {
            const status = attendance[item.id];
            const isSaving = marking[item.id];
            return (
              <View style={styles.card}>
                {/* Avatar */}
                <View style={[
                  styles.avatar,
                  status === 'present' && styles.avatarPresent,
                  status === 'absent' && styles.avatarAbsent,
                ]}>
                  <Text style={styles.avatarText}>{item.name[0].toUpperCase()}</Text>
                </View>

                {/* Info */}
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.name}>{item.name}</Text>
                  <Text style={styles.stop}>
                    <MaterialIcons name="place" size={11} color="#aaa" />
                    {' '}{item.stopId || 'No stop assigned'}
                  </Text>
                </View>

                {/* Attendance buttons */}
                {isSaving ? (
                  <ActivityIndicator size="small" color="#1565C0" />
                ) : (
                  <View style={styles.toggleGroup}>
                    <TouchableOpacity
                      style={[styles.toggleBtn, status === 'present' && styles.togglePresent]}
                      onPress={() => handleMark(item.id, 'present')}
                      disabled={!tripActive}
                    >
                      <MaterialIcons
                        name="check"
                        size={16}
                        color={status === 'present' ? 'white' : tripActive ? '#43A047' : '#ccc'}
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.toggleBtn, status === 'absent' && styles.toggleAbsent]}
                      onPress={() => handleMark(item.id, 'absent')}
                      disabled={!tripActive}
                    >
                      <MaterialIcons
                        name="close"
                        size={16}
                        color={status === 'absent' ? 'white' : tripActive ? '#E53935' : '#ccc'}
                      />
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4faff' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 10 },
  errorText: { color: 'red', textAlign: 'center' },
  emptyText: { color: '#aaa', marginTop: 8 },
  retryBtn: { backgroundColor: '#1565C0', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20 },

  header: { backgroundColor: 'white', padding: 20, paddingTop: 60, elevation: 4 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#1565C0', marginBottom: 6 },
  count: { color: '#FFB300' },

  tripNotice: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 8 },
  tripNoticeText: { fontSize: 12, color: '#E65100', flex: 1 },

  attendanceSummary: { flexDirection: 'row', gap: 8, marginBottom: 8, flexWrap: 'wrap' },
  summaryPill: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20,
  },
  summaryText: { fontSize: 11, fontWeight: '700' },

  search: {
    backgroundColor: '#f0f4f8', padding: 12, borderRadius: 12,
    marginTop: 4, color: '#333',
  },

  card: {
    flexDirection: 'row', backgroundColor: 'white', padding: 14,
    borderRadius: 14, marginBottom: 8, alignItems: 'center', elevation: 1,
  },
  avatar: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: '#90A4AE', justifyContent: 'center', alignItems: 'center',
  },
  avatarPresent: { backgroundColor: '#43A047' },
  avatarAbsent: { backgroundColor: '#EF9A9A' },
  avatarText: { color: 'white', fontWeight: 'bold', fontSize: 17 },

  name: { fontWeight: '700', fontSize: 15, color: '#1a1a1a' },
  stop: { fontSize: 11, color: '#aaa', marginTop: 2 },

  toggleGroup: { flexDirection: 'row', gap: 8 },
  toggleBtn: {
    width: 36, height: 36, borderRadius: 18,
    borderWidth: 1.5, borderColor: '#ddd',
    justifyContent: 'center', alignItems: 'center',
    backgroundColor: 'white',
  },
  togglePresent: { backgroundColor: '#43A047', borderColor: '#43A047' },
  toggleAbsent: { backgroundColor: '#E53935', borderColor: '#E53935' },
});
