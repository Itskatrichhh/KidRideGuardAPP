import React from 'react';
import { View, Text, FlatList, StyleSheet, Image } from 'react-native';

export default function DriverManagement() {
  const drivers = [
    { name: 'Marcus Johnson', bus: '#42', status: 'On Route', rating: '4.9' },
    { name: 'Sarah Jenkins', bus: '#12', status: 'Off Duty', rating: '5.0' },
  ];
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Driver Management</Text>
      <FlatList data={drivers} renderItem={({item}) => (
        <View style={styles.card}>
          <View style={styles.avatar}><Text style={{color:'white'}}>{item.name[0]}</Text></View>
          <View style={{flex:1, marginLeft: 15}}>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.info}>Bus {item.bus} • ⭐ {item.rating}</Text>
          </View>
          <Text style={{color: item.status === 'On Route' ? '#FFB300' : '#666'}}>{item.status}</Text>
        </View>
      )} />
    </View>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4faff', padding: 20, paddingTop: 50 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20, color: '#1565C0' },
  card: { flexDirection: 'row', backgroundColor: 'white', padding: 15, borderRadius: 15, marginBottom: 10, alignItems: 'center' },
  avatar: { width: 45, height: 45, borderRadius: 22, backgroundColor: '#1565C0', justifyContent: 'center', alignItems: 'center' },
  name: { fontWeight: 'bold' }, info: { fontSize: 12, color: '#666' }
});