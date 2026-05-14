import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';

const AdminPlaceholderScreen = () => {
  const { user, logout } = useAuth();

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.iconWrap}>
          <Ionicons name="shield-checkmark-outline" size={52} color="#4f46e5" />
        </View>
        <Text style={styles.title}>Admin Panel</Text>
        <Text style={styles.subtitle}>Welcome, {user?.full_name}</Text>
        <View style={styles.badge}>
          <Ionicons name="construct-outline" size={12} color="#d97706" />
          <Text style={styles.badgeText}>Under Construction</Text>
        </View>
        <Text style={styles.desc}>
          The Admin module is currently being built.{'\n'}
          It will be available in the next update.
        </Text>
        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <Ionicons name="log-out-outline" size={18} color="#ef4444" />
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', justifyContent: 'center', alignItems: 'center', padding: 24 },
  card: { backgroundColor: '#fff', borderRadius: 24, padding: 32, alignItems: 'center', borderWidth: 1, borderColor: '#e2e8f0', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 12, elevation: 4, width: '100%', maxWidth: 360 },
  iconWrap: { width: 96, height: 96, backgroundColor: '#eef2ff', borderRadius: 28, justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  title: { fontSize: 24, fontWeight: '900', color: '#1e293b', marginBottom: 6 },
  subtitle: { fontSize: 14, color: '#64748b', marginBottom: 14 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#fffbeb', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6, marginBottom: 18 },
  badgeText: { fontSize: 12, fontWeight: '700', color: '#d97706' },
  desc: { fontSize: 14, color: '#94a3b8', textAlign: 'center', lineHeight: 22, marginBottom: 28 },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fef2f2', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: '#fecaca' },
  logoutText: { color: '#ef4444', fontWeight: '700', fontSize: 14 },
});

export default AdminPlaceholderScreen;
