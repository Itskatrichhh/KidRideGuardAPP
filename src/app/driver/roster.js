import React, { useEffect, useState, useMemo } from 'react';
import { View, Text, FlatList, TextInput, StyleSheet, ActivityIndicator } from 'react-native';
import { getRoster } from '../../services/driverService';

export default function StudentRoster() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const { students: list } = await getRoster();
        setStudents(list);
      } catch (err) {
        setError(err.response?.data?.error || 'Could not load roster.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return students;
    const q = search.toLowerCase();
    return students.filter((s) => s.name.toLowerCase().includes(q));
  }, [students, search]);

  const statusColor = (status) => (status === 'present' ? '#1565C0' : status === 'absent' ? '#E53935' : '#FFB300');

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#1565C0" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>
          Students Today <Text style={styles.count}>{students.length}</Text>
        </Text>
        <TextInput
          placeholder="Search student name..."
          style={styles.search}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.avatar}>
                <Text style={{ color: 'white' }}>{item.name[0]}</Text>
              </View>
              <View style={{ flex: 1, marginLeft: 15 }}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.stop}>{item.stopName || item.stopId}</Text>
              </View>
              <View style={[styles.pill, { backgroundColor: statusColor(item.status) }]}>
                <Text style={styles.pillText}>{item.status}</Text>
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4faff' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f4faff' },
  errorText: { color: 'red', textAlign: 'center', marginTop: 20 },
  header: { backgroundColor: 'white', padding: 25, paddingTop: 60, elevation: 5 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#1565C0' },
  count: { color: '#FFB300' },
  search: { backgroundColor: '#f0f0f0', padding: 15, borderRadius: 10, marginTop: 15 },
  card: { flexDirection: 'row', backgroundColor: 'white', margin: 15, marginBottom: 0, padding: 15, borderRadius: 15, alignItems: 'center' },
  avatar: { width: 45, height: 45, borderRadius: 22, backgroundColor: '#42A5F5', justifyContent: 'center', alignItems: 'center' },
  name: { fontWeight: 'bold' },
  stop: { fontSize: 12, color: '#666' },
  pill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  pillText: { color: 'white', fontWeight: 'bold', fontSize: 10 },
});
