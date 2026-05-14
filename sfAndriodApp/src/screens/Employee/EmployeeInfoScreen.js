import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Image,
  ActivityIndicator, TouchableOpacity, Linking, RefreshControl
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { employeeService } from '../../services/api';
import { Ionicons } from '@expo/vector-icons';
import moment from 'moment';
import { getProfileImageUrl } from '../../utils/imageHelper';

const API_BASE = 'https://sf.doaguru.com/';

const EmployeeInfoScreen = ({ navigation }) => {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchProfile = async () => {
    try {
      const res = await employeeService.getEmployeeProfile(user.id);
      // API returns array or object depending on version
      const data = Array.isArray(res.data) ? res.data[0] : res.data;
      setProfile(data);
    } catch (e) {
      console.error('Profile fetch error:', e?.response?.data || e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchProfile(); }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchProfile();
    setRefreshing(false);
  };

  // Profile completeness score (same logic as web)
  const requiredFields = [
    'profileIMG','full_name','email_id','mobile_number','designation','department',
    'bloodGroup','DOB','joiningDate','address','employment_status','aadhar_number',
    'pan_number','driving_licence','emergency_contact','bank_account_number',
    'bank_ifsc_number','bank_upi_id',
  ];
  const filledCount = profile
    ? requiredFields.filter(f => profile[f] && profile[f] !== '').length
    : 0;
  const profileScore = Math.round((filledCount / requiredFields.length) * 100);

  const profileImageUri = getProfileImageUrl(profile?.profileIMG, profile?.full_name || user?.full_name);

  // ── Reusable components ────────────────────────────────────────────────

  const InfoRow = ({ icon, label, value, color = '#4f46e5', isLast = false }) => {
    if (!value && value !== 0) return null;
    return (
      <View style={[styles.infoRow, !isLast && styles.infoRowBorder]}>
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

  const SectionHeader = ({ icon, title, color = '#4f46e5' }) => (
    <View style={styles.sectionHead}>
      <View style={[styles.sectionIcon, { backgroundColor: `${color}15` }]}>
        <Ionicons name={icon} size={15} color={color} />
      </View>
      <Text style={[styles.sectionTitle, { color }]}>{title}</Text>
    </View>
  );

  const DocRow = ({ label, link, isLast = false }) => (
    <View style={[styles.docRow, !isLast && styles.infoRowBorder]}>
      <Ionicons name="document-text-outline" size={16} color="#64748b" />
      <Text style={styles.docLabel}>{label}</Text>
      {link ? (
        <TouchableOpacity
          style={styles.viewBtn}
          onPress={() => Linking.openURL(link.startsWith('http') ? link : `${API_BASE}${link}`)}
        >
          <Ionicons name="eye-outline" size={12} color="#4f46e5" />
          <Text style={styles.viewBtnText}>VIEW</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.missingBadge}>
          <Text style={styles.missingText}>MISSING</Text>
        </View>
      )}
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4f46e5" />
        <Text style={styles.loadingText}>Loading your profile...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#4f46e5" />}
      >
        {/* ── Hero Card ── */}
        <View style={styles.hero}>
          <View style={styles.heroTop}>
            <View style={styles.avatarWrap}>
              <Image source={{ uri: profileImageUri }} style={styles.avatar} resizeMode="cover" />
              <View style={[styles.statusDot, {
                backgroundColor: profile?.employment_status === 'active' ? '#10b981' : '#ef4444'
              }]} />
            </View>

            <View style={styles.heroInfo}>
              <Text style={styles.heroName}>{profile?.full_name || user?.full_name}</Text>
              <View style={styles.heroBadgesRow}>
                {profile?.designation ? (
                  <View style={styles.heroBadge}>
                    <Ionicons name="briefcase-outline" size={10} color="#4f46e5" />
                    <Text style={styles.heroBadgeText}>{profile.designation}</Text>
                  </View>
                ) : null}
                {profile?.department ? (
                  <View style={[styles.heroBadge, { backgroundColor: '#ecfdf5' }]}>
                    <Ionicons name="business-outline" size={10} color="#059669" />
                    <Text style={[styles.heroBadgeText, { color: '#059669' }]}>{profile.department}</Text>
                  </View>
                ) : null}
              </View>
              <Text style={styles.empId}>DG{String(user?.id).padStart(5, '0')}</Text>
            </View>
          </View>

          {/* Profile Score Bar */}
          <View style={styles.scoreWrap}>
            <View style={styles.scoreHeader}>
              <Text style={styles.scoreLabel}>Profile Completeness</Text>
              <Text style={[styles.scorePct, {
                color: profileScore > 80 ? '#10b981' : profileScore > 40 ? '#4f46e5' : '#ef4444'
              }]}>{profileScore}%</Text>
            </View>
            <View style={styles.scoreTrack}>
              <View style={[
                styles.scoreFill,
                { width: `${profileScore}%`, backgroundColor: profileScore > 80 ? '#10b981' : profileScore > 40 ? '#4f46e5' : '#ef4444' }
              ]} />
            </View>
            {profileScore < 100 && (
              <Text style={styles.scoreHint}>
                {requiredFields.length - filledCount} fields missing — contact HR to complete your profile
              </Text>
            )}
          </View>
        </View>

        {/* ── Identity & Vitals ── */}
        <View style={styles.card}>
          <SectionHeader icon="finger-print-outline" title="Identity & Vitals" color="#4f46e5" />
          <InfoRow icon="person-outline"     label="Full Name"     value={profile?.full_name}    color="#4f46e5" />
          <InfoRow icon="calendar-outline"   label="Date of Birth" value={profile?.DOB ? moment(profile.DOB).format('DD MMM YYYY') : profile?.DOB} color="#d97706" />
          <InfoRow icon="water-outline"      label="Blood Group"   value={profile?.bloodGroup}   color="#dc2626" />
          <InfoRow icon="id-card-outline"    label="Aadhar Number" value={profile?.aadhar_number} color="#7c3aed" />
          <InfoRow icon="card-outline"       label="PAN Number"    value={profile?.pan_number}   color="#0891b2" />
          <InfoRow icon="car-outline"        label="Driving Licence" value={profile?.driving_licence} color="#059669" isLast />
        </View>

        {/* ── Contact Information ── */}
        <View style={styles.card}>
          <SectionHeader icon="call-outline" title="Contact Information" color="#059669" />
          <InfoRow icon="mail-outline"       label="Email Address"    value={profile?.email_id}         color="#0284c7" />
          <InfoRow icon="call-outline"       label="Mobile Number"    value={profile?.mobile_number}    color="#059669" />
          <InfoRow icon="location-outline"   label="Home Address"     value={profile?.address}          color="#dc2626" />
          <InfoRow icon="warning-outline"    label="Emergency Contact" value={profile?.emergency_contact} color="#f59e0b" isLast />
        </View>

        {/* ── Workforce Profile ── */}
        <View style={styles.card}>
          <SectionHeader icon="briefcase-outline" title="Workforce Profile" color="#d97706" />
          <InfoRow icon="briefcase-outline"  label="Designation"       value={profile?.designation}       color="#d97706" />
          <InfoRow icon="business-outline"   label="Department"        value={profile?.department}        color="#0891b2" />
          <InfoRow icon="calendar-outline"   label="Joining Date"      value={profile?.joiningDate ? moment(profile.joiningDate).format('DD MMM YYYY') : null} color="#4f46e5" />
          <InfoRow icon="ribbon-outline"     label="Employment Status"
            value={profile?.employment_status ? profile.employment_status.toUpperCase() : null} color="#10b981" />
          <InfoRow icon="flash-outline"      label="Electricity Bill IVRS" value={profile?.electricity_bill_ivrs} color="#f59e0b" />
          <InfoRow icon="time-outline"       label="Previous Employer" value={profile?.previous_employer_contact} color="#64748b" isLast />
        </View>

        {/* ── Financial Information ── */}
        <View style={styles.card}>
          <SectionHeader icon="card-outline" title="Financial Information" color="#7c3aed" />
          <InfoRow icon="business-outline"   label="Bank Account No"  value={profile?.bank_account_number} color="#7c3aed" />
          <InfoRow icon="code-outline"       label="IFSC Code"        value={profile?.bank_ifsc_number}   color="#4f46e5" />
          <InfoRow icon="qr-code-outline"    label="UPI ID"           value={profile?.bank_upi_id}        color="#059669" isLast />

          {/* Bank Barcode QR */}
          {profile?.bank_barcode ? (
            <View style={styles.barcodeWrap}>
              <Text style={styles.barcodeLabel}>Payment QR Code</Text>
              <Image
                source={{ uri: `${API_BASE}${profile.bank_barcode}` }}
                style={styles.barcodeImg}
                resizeMode="contain"
              />
            </View>
          ) : null}
        </View>

        {/* ── Documents ── */}
        <View style={styles.card}>
          <SectionHeader icon="folder-outline" title="Document Library" color="#dc2626" />
          <DocRow label="Experience Letter"    link={profile?.previous_company_experience_letter} />
          <DocRow label="Relieving Letter"     link={profile?.previous_company_relieving_letter} />
          <DocRow label="Salary Records"       link={profile?.salary_slips} />
          <DocRow label="Degree Marksheets"    link={profile?.graduation_degree_marksheets} />
          <DocRow label="Electricity Bill"     link={profile?.electricity_bill_image} />
          <DocRow label="Cancelled Cheque"     link={profile?.cancelled_cheque} />
          <DocRow label="Offer Letter"         link={profile?.offer_letter} isLast />
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8fafc' },
  loadingText: { marginTop: 14, fontSize: 14, color: '#94a3b8', fontWeight: '600' },

  // Hero
  hero: {
    backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#f1f5f9', marginBottom: 12
  },
  heroTop: {
    flexDirection: 'row', alignItems: 'center', gap: 16,
    padding: 20, paddingBottom: 16,
  },
  avatarWrap: { position: 'relative' },
  avatar: {
    width: 88, height: 88, borderRadius: 20,
    borderWidth: 3, borderColor: '#e0e7ff',
  },
  statusDot: {
    position: 'absolute', bottom: 4, right: 4,
    width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: '#fff',
  },
  heroInfo: { flex: 1 },
  heroName: { fontSize: 20, fontWeight: '900', color: '#1e293b', marginBottom: 8, lineHeight: 24 },
  heroBadgesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
  heroBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: '#eef2ff', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20,
  },
  heroBadgeText: { fontSize: 10, fontWeight: '700', color: '#4f46e5' },
  empId: { fontSize: 11, color: '#94a3b8', fontWeight: '800', letterSpacing: 1 },

  // Score bar
  scoreWrap: { paddingHorizontal: 20, paddingBottom: 18 },
  scoreHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  scoreLabel: { fontSize: 11, fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 0.5 },
  scorePct: { fontSize: 13, fontWeight: '900' },
  scoreTrack: { height: 8, backgroundColor: '#f1f5f9', borderRadius: 4, overflow: 'hidden' },
  scoreFill: { height: '100%', borderRadius: 4 },
  scoreHint: { marginTop: 8, fontSize: 11, color: '#f59e0b', fontWeight: '600' },

  // Section cards
  card: {
    backgroundColor: '#fff', marginHorizontal: 16, marginBottom: 12,
    borderRadius: 20, borderWidth: 1, borderColor: '#e2e8f0',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03, shadowRadius: 4, elevation: 1,
    overflow: 'hidden',
  },
  sectionHead: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: 16, paddingVertical: 14,
    borderBottomWidth: 1, borderColor: '#f8fafc', backgroundColor: '#fafafa',
  },
  sectionIcon: { width: 30, height: 30, borderRadius: 9, justifyContent: 'center', alignItems: 'center' },
  sectionTitle: { fontSize: 12, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 0.6 },

  // Info rows
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 12 },
  infoRowBorder: { borderBottomWidth: 1, borderColor: '#f8fafc' },
  infoIcon: { width: 34, height: 34, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  infoText: { flex: 1 },
  infoLabel: { fontSize: 10, color: '#94a3b8', fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 2 },
  infoValue: { fontSize: 14, fontWeight: '700', color: '#1e293b' },

  // Barcode
  barcodeWrap: { alignItems: 'center', paddingVertical: 16, borderTopWidth: 1, borderColor: '#f8fafc' },
  barcodeLabel: { fontSize: 10, fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 },
  barcodeImg: { width: 100, height: 100, borderRadius: 8 },

  // Document rows
  docRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 16, paddingVertical: 12,
  },
  docLabel: { flex: 1, fontSize: 13, fontWeight: '600', color: '#475569' },
  viewBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: '#eef2ff', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8,
    borderWidth: 1, borderColor: '#e0e7ff',
  },
  viewBtnText: { fontSize: 10, fontWeight: '800', color: '#4f46e5' },
  missingBadge: {
    backgroundColor: '#fef2f2', paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: 8, borderWidth: 1, borderColor: '#fecaca',
  },
  missingText: { fontSize: 10, fontWeight: '800', color: '#ef4444' },
});

export default EmployeeInfoScreen;
