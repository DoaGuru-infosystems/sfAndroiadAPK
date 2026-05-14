import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Image,
  ScrollView, Alert, ActivityIndicator
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { employeeService } from '../../services/api';
import { Ionicons } from '@expo/vector-icons';
import moment from 'moment';
import { getProfileImageUrl } from '../../utils/imageHelper';

const ProfileScreen = ({ navigation }) => {
  const { user, logout } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await employeeService.getEmployeeProfile(user.id);
        setProfile(Array.isArray(res.data) ? res.data[0] : res.data);
      } catch (e) {
        console.error('Profile fetch error:', e.message);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: logout },
    ]);
  };

  // ── Helpers ───────────────────────────────────────────────────────────
  const avatarUri = getProfileImageUrl(profile?.profileIMG, profile?.full_name || user?.full_name);

  const memberYear = profile?.created_at
    ? moment(profile.created_at).format('YYYY')
    : profile?.joining_date
      ? moment(profile.joining_date).format('YYYY')
      : moment().format('YYYY');

  // ── Info Row Component ─────────────────────────────────────────────────
  const InfoRow = ({ icon, label, value, color = '#4f46e5' }) => {
    if (!value && value !== 0) return null;
    return (
      <View style={styles.infoRow}>
        <View style={[styles.infoIcon, { backgroundColor: `${color}18` }]}>
          <Ionicons name={icon} size={16} color={color} />
        </View>
        <View style={styles.infoText}>
          <Text style={styles.infoLabel}>{label}</Text>
          <Text style={styles.infoValue}>{value}</Text>
        </View>
      </View>
    );
  };

  // ── Menu Item Component ────────────────────────────────────────────────
  const MenuItem = ({ iconName, title, subtitle, onPress, color = '#4f46e5', bgColor = '#eef2ff', danger = false }) => (
    <TouchableOpacity style={styles.menuItem} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.menuLeft}>
        <View style={[styles.iconWrap, { backgroundColor: danger ? '#fef2f2' : bgColor }]}>
          <Ionicons name={iconName} size={20} color={danger ? '#ef4444' : color} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.menuLabel, danger && { color: '#ef4444' }]}>{title}</Text>
          {subtitle ? <Text style={styles.menuSub}>{subtitle}</Text> : null}
        </View>
      </View>
      <Ionicons name="chevron-forward-outline" size={16} color="#cbd5e1" />
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8fafc' }}>
        <ActivityIndicator size="large" color="#4f46e5" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>

      {/* ── DOAGURU Brand Strip ── */}
      {/* <View style={styles.brandStrip}>
        <View style={styles.brandLogoBox}>
          <Image
            source={require('../../../assets/logo.png')}
            style={styles.brandLogoImage}
            resizeMode="contain"
          />
        </View>
        <View>
          <Text style={styles.brandName}>DOAGURU INFOSYSTEMS</Text>
          <Text style={styles.brandSub}>WORKSPACE</Text>
        </View>
      </View> */}

      {/* ── Hero Section ── */}
      <View style={styles.hero}>
        <View style={styles.avatarRing}>
          <Image source={{ uri: avatarUri }} style={styles.avatar} />
          <View style={styles.onlineDot} />
        </View>
        <Text style={styles.name}>{profile?.full_name || user?.full_name}</Text>
        <View style={styles.rolePill}>
          <Ionicons name="shield-checkmark-outline" size={12} color="#7c3aed" />
          <Text style={styles.roleText}>{(profile?.role || 'Employee').toUpperCase()}</Text>
        </View>
        {profile?.emailId || user?.emailId ? (
          <View style={styles.emailRow}>
            <Ionicons name="mail-outline" size={14} color="#94a3b8" />
            <Text style={styles.emailText}>{profile?.emailId || user?.emailId}</Text>
          </View>
        ) : null}
        {profile?.employee_code || user?.employee_code || profile?.emp_code || user?.emp_code ? (
          <View style={[styles.emailRow, { marginTop: 4 }]}>
            <Ionicons name="barcode-outline" size={14} color="#94a3b8" />
            <Text style={styles.emailText}>
              EMP ID: {profile?.employee_code || user?.employee_code || profile?.emp_code || user?.emp_code}
            </Text>
          </View>
        ) : null}
      </View>

      {/* ── Stats Strip ── */}
      <View style={styles.statsStrip}>
        <View style={styles.statItem}>
          <Ionicons name="calendar-outline" size={20} color="#4f46e5" />
          <Text style={styles.statLabel}>Since</Text>
          <Text style={styles.statValue}>{memberYear}</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Ionicons name="person-circle-outline" size={20} color="#4f46e5" />
          <Text style={styles.statLabel}>ID</Text>
          <Text style={styles.statValue}>#{user?.id || 'N/A'}</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Ionicons name="ribbon-outline" size={20} color="#4f46e5" />
          <Text style={styles.statLabel}>Status</Text>
          <Text style={[styles.statValue, { color: '#10b981' }]}>Active</Text>
        </View>
      </View>

      {/* ── Full Profile Info ── */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Personal Information</Text>
        <View style={styles.infoCard}>
          <InfoRow icon="person-outline" label="Full Name" value={profile?.full_name || user?.full_name} color="#4f46e5" />
          <InfoRow icon="mail-outline" label="Email Address" value={profile?.emailId || profile?.email || user?.emailId || user?.email} color="#0284c7" />
          <InfoRow icon="call-outline" label="Phone Number" value={profile?.phone || profile?.mobile || profile?.contact || user?.phone || user?.mobile || user?.contact} color="#059669" />
          <InfoRow icon="shield-outline" label="Role" value={profile?.role || user?.role} color="#7c3aed" />
          <InfoRow icon="briefcase-outline" label="Designation" value={profile?.designation || profile?.position || user?.designation || user?.position} color="#d97706" />
          <InfoRow icon="business-outline" label="Department" value={profile?.department || user?.department} color="#0891b2" />
          <InfoRow icon="location-outline" label="Location" value={profile?.location || profile?.city || user?.location || user?.city} color="#dc2626" />
          <InfoRow icon="home-outline" label="Address" value={profile?.address || user?.address} color="#64748b" />
          <InfoRow icon="calendar-outline" label="Joining Date" value={(profile?.joining_date || user?.joining_date)
            ? moment(profile?.joining_date || user?.joining_date).format('DD MMM YYYY')
            : undefined} color="#4f46e5" />
          <InfoRow icon="id-card-outline" label="Employee Code" value={profile?.employee_code || user?.employee_code || profile?.emp_code || user?.emp_code} color="#7c3aed" />
          <InfoRow icon="barcode-outline" label="User ID" value={profile?.id?.toString() || user?.id?.toString()} color="#94a3b8" />
        </View>
      </View>

      {/* ── Company Info ── */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Company</Text>
        <View style={styles.companyCard}>
          <View style={styles.companyLogoBox}>
            <Ionicons name="briefcase" size={28} color="#4f46e5" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.companyName}>DOAGuru Infosystems Pvt. Ltd.</Text>
            <Text style={styles.companyTagline}>Digital Growth Partner</Text>
            <View style={styles.companyBadge}>
              <Ionicons name="checkmark-circle" size={12} color="#059669" />
              <Text style={styles.companyBadgeText}>Verified Organization</Text>
            </View>
          </View>
        </View>
      </View>

      {/* ── Quick Access ── */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Access</Text>
        <View style={styles.sectionCard}>
          <MenuItem
            iconName="id-card-outline"
            title="My Full Profile"
            subtitle="View all personal & professional info"
            bgColor="#eef2ff" color="#4f46e5"
            onPress={() => navigation.navigate('EmployeeInfo')}
          />
          <View style={styles.sep} />
          <MenuItem
            iconName="clipboard-outline"
            title="Task History"
            subtitle="View all your logged tasks"
            bgColor="#ecfdf5" color="#059669"
            onPress={() => navigation.navigate('TaskReport')}
          />
          <View style={styles.sep} />
          <MenuItem
            iconName="calendar-outline"
            title="Attendance Report"
            subtitle="Monthly attendance & backdate requests"
            bgColor="#fffbeb" color="#d97706"
            onPress={() => navigation.navigate('Attendance')}
          />
          <View style={styles.sep} />
          <MenuItem
            iconName="leaf-outline"
            title="Leave Records"
            subtitle="Apply & view leave history"
            bgColor="#f3e8ff" color="#7c3aed"
            onPress={() => navigation.navigate('Leaves')}
          />
        </View>
      </View>

      {/* ── Sign Out ── */}
      <View style={[styles.section, { marginBottom: 40 }]}>
        <View style={styles.sectionCard}>
          <MenuItem
            iconName="log-out-outline"
            title="Sign Out"
            subtitle="Log out of your account"
            danger
            onPress={handleLogout}
          />
        </View>
      </View>

      <Text style={styles.version}>SF Task App · v1.0.0 · DOAGuru Infosystems</Text>
      <View style={{ height: 40 }} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },

  // Brand strip
  brandStrip: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: '#1e293b', paddingHorizontal: 16, paddingVertical: 12,
  },
  brandLogoBox: {
    width: 32, height: 32, borderRadius: 9, backgroundColor: '#fff',
    justifyContent: 'center', alignItems: 'center', overflow: 'hidden', padding: 2
  },
  brandLogoImage: { width: '100%', height: '100%' },
  brandName: { fontSize: 11, fontWeight: '900', color: '#fff', letterSpacing: 0.5 },
  brandSub: { fontSize: 8, fontWeight: '800', color: '#6366f1', letterSpacing: 2, textTransform: 'uppercase' },

  // Hero
  hero: {
    alignItems: 'center', paddingTop: 28, paddingBottom: 24,
    backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#f1f5f9',
  },
  avatarRing: { position: 'relative', marginBottom: 14 },
  avatar: { width: 96, height: 96, borderRadius: 48, borderWidth: 4, borderColor: '#e0e7ff' },
  onlineDot: {
    position: 'absolute', bottom: 4, right: 4,
    width: 14, height: 14, borderRadius: 7,
    backgroundColor: '#10b981', borderWidth: 2, borderColor: '#fff',
  },
  name: { fontSize: 22, fontWeight: '800', color: '#1e293b', marginBottom: 8 },
  rolePill: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: '#f3e8ff', paddingHorizontal: 12, paddingVertical: 4,
    borderRadius: 20, marginBottom: 10,
  },
  roleText: { fontSize: 10, fontWeight: '800', color: '#7c3aed', letterSpacing: 1 },
  emailRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  emailText: { fontSize: 13, color: '#64748b', fontWeight: '500' },

  // Stats strip
  statsStrip: {
    flexDirection: 'row', backgroundColor: '#fff',
    borderBottomWidth: 1, borderColor: '#f1f5f9',
  },
  statItem: { flex: 1, alignItems: 'center', paddingVertical: 16, gap: 3 },
  statDivider: { width: 1, backgroundColor: '#f1f5f9', marginVertical: 12 },
  statLabel: { fontSize: 9, color: '#94a3b8', fontWeight: '700', textTransform: 'uppercase' },
  statValue: { fontSize: 13, fontWeight: '900', color: '#1e293b' },

  // Sections
  section: { paddingHorizontal: 16, marginTop: 22 },
  sectionTitle: {
    fontSize: 11, fontWeight: '800', color: '#94a3b8',
    textTransform: 'uppercase', letterSpacing: 1,
    marginBottom: 10, paddingLeft: 2,
  },

  // Info card
  infoCard: {
    backgroundColor: '#fff', borderRadius: 18,
    borderWidth: 1, borderColor: '#e2e8f0', overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04, shadowRadius: 4, elevation: 1,
  },
  infoRow: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    paddingHorizontal: 16, paddingVertical: 13,
    borderBottomWidth: 1, borderColor: '#f8fafc',
  },
  infoIcon: {
    width: 36, height: 36, borderRadius: 10,
    justifyContent: 'center', alignItems: 'center',
  },
  infoText: { flex: 1 },
  infoLabel: { fontSize: 10, color: '#94a3b8', fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  infoValue: { fontSize: 14, fontWeight: '700', color: '#1e293b', marginTop: 2 },

  // Company card
  companyCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: '#fff', borderRadius: 18, padding: 16,
    borderWidth: 1, borderColor: '#e2e8f0',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04, shadowRadius: 4, elevation: 1,
  },
  companyLogoBox: {
    width: 56, height: 56, borderRadius: 16,
    backgroundColor: '#eef2ff', justifyContent: 'center', alignItems: 'center',
  },
  companyName: { fontSize: 14, fontWeight: '800', color: '#1e293b', marginBottom: 2 },
  companyTagline: { fontSize: 11, color: '#94a3b8', fontWeight: '500', marginBottom: 6 },
  companyBadge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  companyBadgeText: { fontSize: 10, fontWeight: '700', color: '#059669' },

  // Menu card
  sectionCard: {
    backgroundColor: '#fff', borderRadius: 18,
    borderWidth: 1, borderColor: '#e2e8f0', overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04, shadowRadius: 4, elevation: 1,
  },
  menuItem: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 14, paddingHorizontal: 16,
  },
  menuLeft: { flexDirection: 'row', alignItems: 'center', gap: 14, flex: 1 },
  iconWrap: { width: 38, height: 38, borderRadius: 11, justifyContent: 'center', alignItems: 'center' },
  menuLabel: { fontSize: 14, fontWeight: '700', color: '#1e293b' },
  menuSub: { fontSize: 11, color: '#94a3b8', marginTop: 1 },
  sep: { height: 1, backgroundColor: '#f8fafc', marginHorizontal: 16 },

  version: { textAlign: 'center', color: '#e2e8f0', fontSize: 11, marginTop: 10 },
});

export default ProfileScreen;
