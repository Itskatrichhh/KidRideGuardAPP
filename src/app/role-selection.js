import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Stack, useRouter, useLocalSearchParams } from 'expo-router';
import { selectRole, roleHomeRoute } from '../services/authService';

// Display metadata only — which roles actually show up here is decided
// entirely by the server response (see otp-verify.js), never hardcoded here.
const ROLE_META = {
  superadmin: { title: 'SuperAdmin', icon: 'admin-panel-settings', desc: 'System-wide control and platform configuration.' },
  admin: { title: 'School Admin', icon: 'domain', desc: 'Manage fleets, routes, and student rosters.' },
  driver: { title: 'Bus Driver', icon: 'directions-bus', desc: 'Access daily routes and passenger boarding.' },
  parent: { title: 'Parent', icon: 'family-restroom', desc: 'Track real-time bus locations and student alerts.' },
};

export default function RoleSelectionScreen() {
  const router = useRouter();
  const { tempToken, roles: rolesParam } = useLocalSearchParams();
  const roles = JSON.parse(rolesParam || '[]'); // roles the SERVER confirmed for this phone

  const [selectedRole, setSelectedRole] = useState(roles[0] || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleContinue = async () => {
    if (!selectedRole) return;
    setLoading(true);
    setError('');
    try {
      const confirmedRole = await selectRole(tempToken, selectedRole);
      router.replace(roleHomeRoute(confirmedRole));
    } catch (err) {
      setError(err.response?.data?.error || 'Could not switch to that role. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <Text style={styles.header}>This number has multiple roles</Text>
        <Text style={styles.subHeader}>Choose how you want to use KidRideGuard right now.</Text>

        {roles.map((roleId) => {
          const meta = ROLE_META[roleId];
          if (!meta) return null; // unknown role string — skip rather than crash
          return (
            <TouchableOpacity
              key={roleId}
              style={[styles.card, selectedRole === roleId && styles.activeCard]}
              onPress={() => setSelectedRole(roleId)}
            >
              <View style={[styles.iconBox, selectedRole === roleId && styles.activeIconBox]}>
                <MaterialIcons name={meta.icon} size={28} color={selectedRole === roleId ? 'white' : '#1565C0'} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.roleTitle, selectedRole === roleId && { color: 'white' }]}>{meta.title}</Text>
                <Text style={[styles.roleDesc, selectedRole === roleId && { color: 'white' }]}>{meta.desc}</Text>
              </View>
            </TouchableOpacity>
          );
        })}

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <TouchableOpacity style={styles.continueBtn} onPress={handleContinue} disabled={loading}>
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <>
              <Text style={styles.continueText}>Continue</Text>
              <MaterialIcons name="arrow-forward" size={20} color="white" />
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4faff', paddingTop: 60 },
  header: { fontSize: 24, fontWeight: '700', textAlign: 'center', color: '#0d1e25' },
  subHeader: { fontSize: 14, color: '#666', textAlign: 'center', marginBottom: 30 },
  card: { flexDirection: 'row', backgroundColor: 'white', padding: 20, borderRadius: 20, marginBottom: 10, alignItems: 'center', elevation: 3 },
  activeCard: { backgroundColor: '#1565C0' },
  iconBox: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#E3F2FD', justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  activeIconBox: { backgroundColor: 'rgba(255,255,255,0.2)' },
  roleTitle: { fontSize: 18, fontWeight: '600', color: '#0d1e25' },
  roleDesc: { fontSize: 12, color: '#666' },
  error: { color: 'red', textAlign: 'center', marginTop: 10 },
  continueBtn: { backgroundColor: '#FFB300', flexDirection: 'row', padding: 18, borderRadius: 50, justifyContent: 'center', alignItems: 'center', marginTop: 20 },
  continueText: { color: 'white', fontSize: 18, fontWeight: '700', marginRight: 10 },
});
